import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AccessMode = 'both' | 'private_only' | 'public_only';
export type AccessMode = 'both' | 'private_only' | 'public_only' | 'specific_only';
export interface UserAccessSettings {
  id: string;
  user_id: string;
  access_mode: AccessMode;
  created_at: string;
  updated_at: string;
}

export const useUserAccessSettings = (userId: string | null) => {
  const [accessSettings, setAccessSettings] = useState<UserAccessSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAccessSettings = useCallback(async () => {
    if (!userId) {
      setAccessSettings(null);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("user_access_settings")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      setAccessSettings(data as UserAccessSettings | null);
    } catch (error) {
      console.error("Error fetching user access settings:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchAccessSettings();
  }, [fetchAccessSettings]);

  const updateAccessMode = async (accessMode: AccessMode) => {
    if (!userId) return { success: false, error: "No user selected" };

    try {
      if (accessSettings) {
        // Update existing
        const { error } = await supabase
          .from("user_access_settings")
          .update({ access_mode: accessMode })
          .eq("user_id", userId);

        if (error) throw error;
        setAccessSettings(prev => prev ? { ...prev, access_mode: accessMode } : null);
      } else {
        // Insert new
        const { data, error } = await supabase
          .from("user_access_settings")
          .insert({ user_id: userId, access_mode: accessMode })
          .select()
          .single();

        if (error) throw error;
        setAccessSettings(data as UserAccessSettings);
      }

      return { success: true };
    } catch (error: any) {
      console.error("Error updating access settings:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    accessSettings,
    isLoading,
    updateAccessMode,
    refetch: fetchAccessSettings,
  };
};
