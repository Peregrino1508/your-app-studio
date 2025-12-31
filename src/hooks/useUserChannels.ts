import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface UserChannel {
  id: string;
  user_id: string;
  channel_id: string;
  created_at: string;
}

export const useUserChannels = (userId: string | null) => {
  const [userChannels, setUserChannels] = useState<UserChannel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserChannels = useCallback(async () => {
    if (!userId) {
      setUserChannels([]);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("user_channels")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setUserChannels(data || []);
    } catch (error) {
      console.error("Error fetching user channels:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUserChannels();
  }, [fetchUserChannels]);

  const addChannelToUser = async (channelId: string) => {
    if (!userId) return { success: false, error: "No user selected" };

    try {
      const { data, error } = await supabase
        .from("user_channels")
        .insert({
          user_id: userId,
          channel_id: channelId,
        })
        .select()
        .single();

      if (error) throw error;

      setUserChannels((prev) => [...prev, data]);
      return { success: true, data };
    } catch (error: any) {
      console.error("Error adding channel to user:", error);
      return { success: false, error: error.message };
    }
  };

  const removeChannelFromUser = async (channelId: string) => {
    if (!userId) return { success: false, error: "No user selected" };

    try {
      const { error } = await supabase
        .from("user_channels")
        .delete()
        .eq("user_id", userId)
        .eq("channel_id", channelId);

      if (error) throw error;

      setUserChannels((prev) => prev.filter((uc) => uc.channel_id !== channelId));
      return { success: true };
    } catch (error: any) {
      console.error("Error removing channel from user:", error);
      return { success: false, error: error.message };
    }
  };

  const isChannelAssigned = (channelId: string) => {
    return userChannels.some((uc) => uc.channel_id === channelId);
  };

  return {
    userChannels,
    isLoading,
    addChannelToUser,
    removeChannelFromUser,
    isChannelAssigned,
    refetch: fetchUserChannels,
  };
};
