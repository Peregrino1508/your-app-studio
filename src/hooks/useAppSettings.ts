import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface AppSettings {
  platform_name: string;
  platform_logo: string | null;
  platform_banner: string | null;
}

export const useAppSettings = () => {
  const [settings, setSettings] = useState<AppSettings>({
    platform_name: "MeuTube",
    platform_logo: null,
    platform_banner: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("app_settings")
        .select("key, value");

      if (error) throw error;

      const settingsMap: AppSettings = {
        platform_name: "MeuTube",
        platform_logo: null,
        platform_banner: null,
      };

      data?.forEach((row) => {
        if (row.key === "platform_name") {
          settingsMap.platform_name = row.value || "MeuTube";
        } else if (row.key === "platform_logo") {
          settingsMap.platform_logo = row.value;
        } else if (row.key === "platform_banner") {
          settingsMap.platform_banner = row.value;
        }
      });

      setSettings(settingsMap);
    } catch (error) {
      console.error("Error fetching app settings:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSetting = async (key: string, value: string | null) => {
    try {
      const { error } = await supabase
        .from("app_settings")
        .update({ value, updated_at: new Date().toISOString() })
        .eq("key", key);

      if (error) throw error;

      setSettings((prev) => ({
        ...prev,
        [key]: value,
      }));

      return { success: true };
    } catch (error: any) {
      console.error("Error updating setting:", error);
      return { success: false, error: error.message };
    }
  };

  const uploadLogo = async (file: File) => {
    try {
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      
      if (fileExt !== 'png' && fileExt !== 'jpg' && fileExt !== 'jpeg') {
        throw new Error("Formato inválido. Use PNG ou JPEG.");
      }

      if (file.size > 2 * 1024 * 1024) {
        throw new Error("Arquivo muito grande. Máximo 2MB.");
      }

      const fileName = `logo-${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('platform-assets')
        .upload(fileName, file, { upsert: true });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('platform-assets')
        .getPublicUrl(fileName);

      await updateSetting('platform_logo', publicUrl);

      return { success: true, url: publicUrl };
    } catch (error: any) {
      console.error("Error uploading logo:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    settings,
    isLoading,
    updateSetting,
    uploadLogo,
    refetch: fetchSettings,
  };
};
