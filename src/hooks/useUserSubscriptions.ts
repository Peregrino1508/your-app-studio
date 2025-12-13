import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useUserSubscriptions = (userId: string | undefined) => {
  const [subscribedChannelIds, setSubscribedChannelIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSubscriptions = useCallback(async () => {
    if (!userId) {
      setSubscribedChannelIds([]);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("channel_subscriptions")
        .select("channel_id")
        .eq("user_id", userId);

      if (error) throw error;
      setSubscribedChannelIds(data?.map((s) => s.channel_id) || []);
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  return {
    subscribedChannelIds,
    isLoading,
    refetch: fetchSubscriptions,
  };
};
