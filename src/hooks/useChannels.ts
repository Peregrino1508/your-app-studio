import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface Channel {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  subscriber_count: number;
  visibility: string;
  client_id: string | null;
  created_at: string;
}

export const useChannels = () => {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchChannels = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("channels")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      setChannels(data || []);
    } catch (error) {
      console.error("Error fetching channels:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  const addChannel = async (channel: { 
    name: string; 
    description?: string; 
    avatar_url?: string;
    visibility?: 'public' | 'private' | 'both' | 'user_specific' | 'user_specific_public' | 'user_specific_private' | 'user_specific_both';
    client_id?: string | null;
  }) => {
    try {
      const { data, error } = await supabase
        .from("channels")
        .insert({
          name: channel.name,
          description: channel.description || null,
          avatar_url: channel.avatar_url || null,
          visibility: channel.visibility || 'public',
          client_id: channel.client_id || null,
        })
        .select()
        .single();

      if (error) throw error;

      setChannels((prev) => [...prev, data]);
      return { success: true, data };
    } catch (error: any) {
      console.error("Error adding channel:", error);
      return { success: false, error: error.message };
    }
  };

  const updateChannel = async (id: string, updates: Partial<Channel>) => {
    try {
      const { data, error } = await supabase
        .from("channels")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      // When channel visibility changes, propagate to all videos in this channel
      // by resetting them to 'channel' (inherit). Manual per-video overrides afterwards still work.
      if (updates.visibility !== undefined) {
        const { error: videosError } = await supabase
          .from("videos")
          .update({ visibility: "channel" })
          .eq("channel_id", id);
        if (videosError) {
          console.error("Error propagating visibility to videos:", videosError);
        }
      }

      setChannels((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
      return { success: true, data };
    } catch (error: any) {
      console.error("Error updating channel:", error);
      return { success: false, error: error.message };
    }
  };

  const deleteChannel = async (id: string) => {
    try {
      const { error } = await supabase
        .from("channels")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setChannels((prev) => prev.filter((c) => c.id !== id));
      return { success: true };
    } catch (error: any) {
      console.error("Error deleting channel:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    channels,
    isLoading,
    addChannel,
    updateChannel,
    deleteChannel,
    refetch: fetchChannels,
  };
};
