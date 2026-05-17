import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type BannerEffect = "fade" | "slide" | "zoom" | "kenburns" | "flip";

export interface AppSettings {
  platform_name: string;
  platform_logo: string | null;
  platform_banner: string | null; // legacy single banner (used as fallback)
  platform_banners: string[]; // ordered list of banner URLs
  banner_interval_seconds: number;
  banner_effect: BannerEffect;
}

const DEFAULTS: AppSettings = {
  platform_name: "MeuTube",
  platform_logo: null,
  platform_banner: null,
  platform_banners: [],
  banner_interval_seconds: 5,
  banner_effect: "fade",
};

export const useAppSettings = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULTS);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase.from("app_settings").select("key, value");
      if (error) throw error;

      const next: AppSettings = { ...DEFAULTS };

      data?.forEach((row) => {
        const v = row.value;
        switch (row.key) {
          case "platform_name":
            next.platform_name = v || "MeuTube";
            break;
          case "platform_logo":
            next.platform_logo = v;
            break;
          case "platform_banner":
            next.platform_banner = v;
            break;
          case "platform_banners":
            if (v) {
              try {
                const parsed = JSON.parse(v);
                if (Array.isArray(parsed)) next.platform_banners = parsed.filter((x) => typeof x === "string");
              } catch {
                next.platform_banners = [];
              }
            }
            break;
          case "banner_interval_seconds": {
            const n = parseInt(v || "5", 10);
            next.banner_interval_seconds = Number.isFinite(n) && n > 0 ? n : 5;
            break;
          }
          case "banner_effect":
            if (["fade", "slide", "zoom", "kenburns", "flip"].includes(v || "")) {
              next.banner_effect = v as BannerEffect;
            }
            break;
        }
      });

      // Backwards compat: if list empty but legacy single banner exists, use it
      if (next.platform_banners.length === 0 && next.platform_banner) {
        next.platform_banners = [next.platform_banner];
      }

      setSettings(next);
    } catch (error) {
      console.error("Error fetching app settings:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const upsertSetting = async (key: string, value: string | null) => {
    // Branding settings are per-owner (admin or subadmin). owner_id = current user.
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Não autenticado");

    const { data: existing } = await supabase
      .from("app_settings")
      .select("id")
      .eq("key", key)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("app_settings")
        .update({ value, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("app_settings")
        .insert({ key, value, owner_id: user.id });
      if (error) throw error;
    }
  };

  const updateSetting = async (key: keyof AppSettings, value: string | null) => {
    try {
      await upsertSetting(key, value);
      setSettings((prev) => ({ ...prev, [key]: value as any }));
      return { success: true };
    } catch (error: any) {
      console.error("Error updating setting:", error);
      return { success: false, error: error.message };
    }
  };

  const updateBanners = async (banners: string[]) => {
    try {
      await upsertSetting("platform_banners", JSON.stringify(banners));
      // Keep legacy single-banner field in sync with first item for backwards compat
      await upsertSetting("platform_banner", banners[0] ?? null);
      setSettings((prev) => ({
        ...prev,
        platform_banners: banners,
        platform_banner: banners[0] ?? null,
      }));
      return { success: true };
    } catch (error: any) {
      console.error("Error updating banners:", error);
      return { success: false, error: error.message };
    }
  };

  const updateBannerInterval = async (seconds: number) => {
    try {
      await upsertSetting("banner_interval_seconds", String(seconds));
      setSettings((prev) => ({ ...prev, banner_interval_seconds: seconds }));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const updateBannerEffect = async (effect: BannerEffect) => {
    try {
      await upsertSetting("banner_effect", effect);
      setSettings((prev) => ({ ...prev, banner_effect: effect }));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const uploadLogo = async (file: File) => uploadAsset(file, "logo", "platform_logo");

  const uploadBanner = async (file: File) => {
    const result = await uploadAsset(file, "banner", null);
    return result;
  };

  const addBannerFromFile = async (file: File) => {
    const result = await uploadAsset(file, "banner", null);
    if (!result.success || !result.url) return result;
    const next = [...settings.platform_banners, result.url];
    const upd = await updateBanners(next);
    if (!upd.success) return upd;
    return { success: true, url: result.url };
  };

  const removeBannerAt = async (index: number) => {
    const next = settings.platform_banners.filter((_, i) => i !== index);
    return updateBanners(next);
  };

  const moveBanner = async (index: number, direction: -1 | 1) => {
    const next = [...settings.platform_banners];
    const target = index + direction;
    if (target < 0 || target >= next.length) return { success: true };
    [next[index], next[target]] = [next[target], next[index]];
    return updateBanners(next);
  };

  const uploadAsset = async (
    file: File,
    prefix: string,
    settingKey: "platform_logo" | "platform_banner" | null,
  ) => {
    try {
      const fileExt = file.name.split(".").pop()?.toLowerCase();
      if (fileExt !== "png" && fileExt !== "jpg" && fileExt !== "jpeg" && fileExt !== "webp") {
        throw new Error("Formato inválido. Use PNG, JPEG ou WEBP.");
      }

      const maxSize = prefix === "banner" ? 5 * 1024 * 1024 : 2 * 1024 * 1024;
      if (file.size > maxSize) {
        throw new Error(`Arquivo muito grande. Máximo ${maxSize / 1024 / 1024}MB.`);
      }

      const { data: { user } } = await supabase.auth.getUser();
      const folder = user?.id ?? "shared";
      const fileName = `${folder}/${prefix}-${Date.now()}.${fileExt}`;

      const { error } = await supabase.storage
        .from("platform-assets")
        .upload(fileName, file, { upsert: true });
      if (error) throw error;

      const {
        data: { publicUrl },
      } = supabase.storage.from("platform-assets").getPublicUrl(fileName);

      if (settingKey) {
        await updateSetting(settingKey, publicUrl);
      }

      return { success: true, url: publicUrl };
    } catch (error: any) {
      console.error("Error uploading asset:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    settings,
    isLoading,
    updateSetting,
    uploadLogo,
    uploadBanner,
    addBannerFromFile,
    removeBannerAt,
    moveBanner,
    updateBanners,
    updateBannerInterval,
    updateBannerEffect,
    refetch: fetchSettings,
  };
};
