import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export const useChannelSubscription = (channelId: string | undefined, userId: string | undefined) => {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [subscriberCount, setSubscriberCount] = useState(0);

  const checkSubscription = useCallback(async () => {
    if (!channelId || !userId) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("channel_subscriptions")
        .select("id")
        .eq("channel_id", channelId)
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      setIsSubscribed(!!data);
    } catch (error) {
      console.error("Error checking subscription:", error);
    } finally {
      setIsLoading(false);
    }
  }, [channelId, userId]);

  const fetchSubscriberCount = useCallback(async () => {
    if (!channelId) return;

    try {
      const { data, error } = await supabase
        .from("channels")
        .select("subscriber_count")
        .eq("id", channelId)
        .single();

      if (error) throw error;
      setSubscriberCount(data?.subscriber_count || 0);
    } catch (error) {
      console.error("Error fetching subscriber count:", error);
    }
  }, [channelId]);

  useEffect(() => {
    checkSubscription();
    fetchSubscriberCount();
  }, [checkSubscription, fetchSubscriberCount]);

  const toggleSubscription = async () => {
    if (!channelId || !userId) {
      toast({
        title: "Faça login",
        description: "Você precisa estar logado para se inscrever.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (isSubscribed) {
        const { error } = await supabase
          .from("channel_subscriptions")
          .delete()
          .eq("channel_id", channelId)
          .eq("user_id", userId);

        if (error) throw error;
        setIsSubscribed(false);
        setSubscriberCount((prev) => Math.max(0, prev - 1));
        toast({ title: "Inscrição cancelada" });
      } else {
        const { error } = await supabase
          .from("channel_subscriptions")
          .insert({
            channel_id: channelId,
            user_id: userId,
          });

        if (error) throw error;
        setIsSubscribed(true);
        setSubscriberCount((prev) => prev + 1);
        toast({ title: "Inscrito com sucesso!" });
      }
    } catch (error: any) {
      console.error("Error toggling subscription:", error);
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return {
    isSubscribed,
    isLoading,
    subscriberCount,
    toggleSubscription,
  };
};
