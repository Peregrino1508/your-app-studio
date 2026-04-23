import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AccessMode = 'both' | 'private_only' | 'public_only';

export interface CurrentUserAccess {
  accessMode: AccessMode;
  assignedChannelIds: string[];
}

const normalizeAccessMode = (value: string | null | undefined): AccessMode => {
  if (value === 'private' || value === 'private_only') return 'private_only';
  if (value === 'public' || value === 'public_only') return 'public_only';
  return 'both';
};

export const useCurrentUserAccess = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [accessMode, setAccessMode] = useState<AccessMode>('public_only');
  const [assignedChannelIds, setAssignedChannelIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      setUserId(session?.user?.id ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setUserId(session?.user?.id ?? null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserAccess = useCallback(async () => {
    if (!userId) {
      setAccessMode('public_only');
      setAssignedChannelIds([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const [{ data: accessData, error: accessError }, { data: channelsData, error: channelsError }] = await Promise.all([
        supabase
          .from("user_access_settings")
          .select("access_mode")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("user_channels")
          .select("channel_id")
          .eq("user_id", userId),
      ]);

      if (accessError) throw accessError;
      if (channelsError) throw channelsError;

      setAccessMode(normalizeAccessMode(accessData?.access_mode));
      setAssignedChannelIds(channelsData?.map((channel) => channel.channel_id) ?? []);
    } catch (error) {
      console.error("Error fetching user access:", error);
      setAccessMode('public_only');
      setAssignedChannelIds([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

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
