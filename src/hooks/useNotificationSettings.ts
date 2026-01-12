import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const useNotificationSettings = () => {
  const { user } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchSettings();
    }
  }, [user?.id]);

  const fetchSettings = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("notification_settings")
        .select("new_video_notifications")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      
      if (data) {
        setNotificationsEnabled(data.new_video_notifications);
      } else {
        // Default to enabled
        setNotificationsEnabled(true);
      }
    } catch (error) {
      console.error("Error fetching notification settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleNotifications = async (enabled: boolean) => {
    if (!user?.id) return false;
    
    try {
      // Check if record exists
      const { data: existing } = await supabase
        .from("notification_settings")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("notification_settings")
          .update({ 
            new_video_notifications: enabled,
            updated_at: new Date().toISOString()
          })
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("notification_settings")
          .insert({
            user_id: user.id,
            new_video_notifications: enabled
          });

        if (error) throw error;
      }

      setNotificationsEnabled(enabled);
      return true;
    } catch (error) {
      console.error("Error updating notification settings:", error);
      return false;
    }
  };

  return {
    notificationsEnabled,
    isLoading,
    toggleNotifications,
    refetch: fetchSettings
  };
};
