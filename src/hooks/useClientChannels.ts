import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface ClientChannel {
  id: string;
  client_id: string;
  channel_id: string;
  created_at: string;
}

export const useClientChannels = (clientId: string | null) => {
  const [clientChannels, setClientChannels] = useState<ClientChannel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchClientChannels = useCallback(async () => {
    if (!clientId) {
      setClientChannels([]);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("client_channels")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setClientChannels(data || []);
    } catch (error) {
      console.error("Error fetching client channels:", error);
    } finally {
      setIsLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    fetchClientChannels();
  }, [fetchClientChannels]);

  const addChannelToClient = async (channelId: string) => {
    if (!clientId) return { success: false, error: "No client selected" };

    try {
      const { data, error } = await supabase
        .from("client_channels")
        .insert({
          client_id: clientId,
          channel_id: channelId,
        })
        .select()
        .single();

      if (error) throw error;

      setClientChannels((prev) => [...prev, data]);
      return { success: true, data };
    } catch (error: any) {
      console.error("Error adding channel to client:", error);
      return { success: false, error: error.message };
    }
  };

  const removeChannelFromClient = async (channelId: string) => {
    if (!clientId) return { success: false, error: "No client selected" };

    try {
      const { error } = await supabase
        .from("client_channels")
        .delete()
        .eq("client_id", clientId)
        .eq("channel_id", channelId);

      if (error) throw error;

      setClientChannels((prev) => prev.filter((cc) => cc.channel_id !== channelId));
      return { success: true };
    } catch (error: any) {
      console.error("Error removing channel from client:", error);
      return { success: false, error: error.message };
    }
  };

  const isChannelAssigned = (channelId: string) => {
    return clientChannels.some((cc) => cc.channel_id === channelId);
  };

  return {
    clientChannels,
    isLoading,
    addChannelToClient,
    removeChannelFromClient,
    isChannelAssigned,
    refetch: fetchClientChannels,
  };
};
