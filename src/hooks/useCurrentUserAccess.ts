import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type AccessMode = 'both' | 'private_only' | 'public_only';

export interface CurrentUserAccess {
  accessMode: AccessMode;
  assignedChannelIds: string[];
}

export const useCurrentUserAccess = () => {
  const { user, isAdmin } = useAuth();
  const [accessMode, setAccessMode] = useState<AccessMode>('public_only');
  const [assignedChannelIds, setAssignedChannelIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserAccess = useCallback(async () => {
    if (!user?.id || isAdmin) {
      setAccessMode('public_only');
      setAssignedChannelIds([]);
      setIsLoading(false);
      return;
    }

    try {
      // Fetch access settings
      const { data: accessData } = await supabase
        .from("user_access_settings")
        .select("access_mode")
        .eq("user_id", user.id)
        .maybeSingle();

      if (accessData) {
        setAccessMode(accessData.access_mode as AccessMode);
      } else {
        setAccessMode('public_only');
      }

      // Fetch assigned channels
      const { data: channelsData } = await supabase
        .from("user_channels")
        .select("channel_id")
        .eq("user_id", user.id);

      setAssignedChannelIds(channelsData?.map(c => c.channel_id) || []);
    } catch (error) {
      console.error("Error fetching user access:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, isAdmin]);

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
