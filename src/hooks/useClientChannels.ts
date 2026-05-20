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

  const addChannelToClient = async (channelId: string) => {
    if (!clientId) return { success: false, error: "No client selected" };

    try {
      // First, add the channel to client_channels
      const { data, error } = await supabase
        .from("client_channels")
        .insert({
          client_id: clientId,
          channel_id: channelId,
        })
        .select()
        .single();

      if (error) throw error;

      // Then, update all videos from this channel to be private to this client
      const { error: videosError } = await supabase
        .from("videos")
        .update({ client_id: clientId })
        .eq("channel_id", channelId);

      if (videosError) {
        console.error("Error updating videos to private:", videosError);
        // Don't fail the operation, just log the error
      }

      // Enforce "specific area" rule: if the channel is currently marked as
      // plain public / private / both, flip it to user_specific so it only
      // appears for the explicitly assigned clients/users. If the admin had
      // already chosen a user_specific_* variant (mixing with public/private),
      // we leave it alone.
      const { data: channelData } = await supabase
        .from("channels")
        .select("visibility")
        .eq("id", channelId)
        .maybeSingle();

      if (channelData && ['public', 'private', 'both'].includes(channelData.visibility)) {
        const { error: visError } = await supabase
          .from("channels")
          .update({ visibility: 'user_specific' })
          .eq("id", channelId);
        if (visError) {
          console.error("Error enforcing specific visibility on channel:", visError);
        }
      }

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
