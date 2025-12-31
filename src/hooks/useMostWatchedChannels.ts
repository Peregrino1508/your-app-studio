import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ChannelViewCount {
  channelId: string;
  viewCount: number;
}

export const useMostWatchedChannels = (userId: string | undefined, subscribedChannelIds: string[]) => {
  const [channelViewCounts, setChannelViewCounts] = useState<ChannelViewCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMostWatched = useCallback(async () => {
    if (!userId || subscribedChannelIds.length === 0) {
      setChannelViewCounts([]);
      setIsLoading(false);
      return;
    }

    try {
      // Get all video views for the user
      const { data: views, error: viewsError } = await supabase
        .from("video_views")
        .select("video_id")
        .eq("user_id", userId);

      if (viewsError) throw viewsError;

      if (!views || views.length === 0) {
        // No views, return subscribed channels in original order
        setChannelViewCounts(subscribedChannelIds.map(id => ({ channelId: id, viewCount: 0 })));
        setIsLoading(false);
        return;
      }

      const videoIds = views.map(v => v.video_id);

      // Get the channels for these videos
      const { data: videos, error: videosError } = await supabase
        .from("videos")
        .select("id, channel_id")
        .in("id", videoIds);

      if (videosError) throw videosError;

      // Count views per channel (only for subscribed channels)
      const countMap: Record<string, number> = {};
      subscribedChannelIds.forEach(id => {
        countMap[id] = 0;
      });

      videos?.forEach(video => {
        if (video.channel_id && subscribedChannelIds.includes(video.channel_id)) {
          countMap[video.channel_id] = (countMap[video.channel_id] || 0) + 1;
        }
      });

      // Convert to array and sort by count descending
      const sorted = Object.entries(countMap)
        .map(([channelId, viewCount]) => ({ channelId, viewCount }))
        .sort((a, b) => b.viewCount - a.viewCount);

      setChannelViewCounts(sorted);
    } catch (error) {
      console.error("Error fetching most watched channels:", error);
      // Fallback to subscribed channels in original order
      setChannelViewCounts(subscribedChannelIds.map(id => ({ channelId: id, viewCount: 0 })));
    } finally {
      setIsLoading(false);
    }
  }, [userId, subscribedChannelIds]);

  useEffect(() => {
    fetchMostWatched();
  }, [fetchMostWatched]);

  // Return top 5 channel IDs sorted by most watched
  const topChannelIds = channelViewCounts.slice(0, 5).map(c => c.channelId);

  return {
    topChannelIds,
    channelViewCounts,
    isLoading,
    refetch: fetchMostWatched,
  };
};
