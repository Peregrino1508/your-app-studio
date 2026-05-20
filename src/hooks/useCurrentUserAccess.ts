import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type AccessMode = 'both' | 'private_only' | 'public_only' | 'specific_only';

export interface CurrentUserAccess {
  accessMode: AccessMode;
  assignedChannelIds: string[];
}

const normalizeAccessMode = (value: string | null | undefined): AccessMode => {
const normalizeAccessMode = (value: string | null | undefined): AccessMode => {
  if (value === 'private' || value === 'private_only') return 'private_only';
  if (value === 'public' || value === 'public_only') return 'public_only';
  if (value === 'specific' || value === 'specific_only') return 'specific_only';
  return 'both';
};
export const useCurrentUserAccess = () => {
  const { user } = useAuth();
  const [accessMode, setAccessMode] = useState<AccessMode>('public_only');
  const [assignedChannelIds, setAssignedChannelIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserAccess = useCallback(async () => {
    if (!user?.id) {
      setAccessMode('public_only');
      setAssignedChannelIds([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const [accessRes, channelsRes, clientRes] = await Promise.all([
        supabase
          .from("user_access_settings")
          .select("access_mode")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("user_channels")
          .select("channel_id")
          .eq("user_id", user.id),
        supabase
          .from("clients")
          .select("id, access_mode")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      const effectiveAccessMode = normalizeAccessMode(
        accessRes.data?.access_mode || clientRes.data?.access_mode
      );
      
      let allAssignedChannelIds = (channelsRes.data ?? []).map((c) => c.channel_id);

      // If user is a client, also fetch channels from client_channels
      if (clientRes.data?.id) {
        const { data: clientChannelsData } = await supabase
          .from("client_channels")
          .select("channel_id")
          .eq("client_id", clientRes.data.id);
        
        if (clientChannelsData) {
          const clientChannelIds = clientChannelsData.map((c) => c.channel_id);
          // Merge and remove duplicates
          allAssignedChannelIds = Array.from(new Set([...allAssignedChannelIds, ...clientChannelIds]));
        }
      }
      
      setAccessMode(effectiveAccessMode);
      setAssignedChannelIds(allAssignedChannelIds);
    } catch (error) {
      console.error("Error fetching user access:", error);
      setAccessMode('public_only');
      setAssignedChannelIds([]);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchUserAccess();
  }, [fetchUserAccess]);

  return {
    accessMode,
    assignedChannelIds,
    isLoading,
    refetch: fetchUserAccess,
  };
};
