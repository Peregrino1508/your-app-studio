import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Video } from "@/types/video";

interface VideoView {
  id: string;
  video_id: string;
  user_id: string;
  created_at: string;
  video: Video | null;
}

export const useVideoHistory = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<VideoView[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHistory = async () => {
    if (!user) {
      setHistory([]);
      setIsLoading(false);
      return;
    }

    try {
      // Get unique video views for the user, ordered by most recent
      const { data: viewsData, error: viewsError } = await supabase
        .from("video_views")
        .select("id, video_id, user_id, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (viewsError) throw viewsError;

      if (!viewsData || viewsData.length === 0) {
        setHistory([]);
        setIsLoading(false);
        return;
      }

      // Get unique video IDs (keep most recent view for each video)
      const uniqueVideoIds = [...new Set(viewsData.map(v => v.video_id))];
      const uniqueViews = uniqueVideoIds.map(videoId => 
        viewsData.find(v => v.video_id === videoId)!
      );

      // Fetch video details for all viewed videos
      const { data: videosData, error: videosError } = await supabase
        .from("videos")
        .select("*")
        .in("id", uniqueVideoIds);

      if (videosError) throw videosError;

      // Map views with video details
      const historyWithVideos: VideoView[] = uniqueViews.map(view => {
        const videoData = videosData?.find(v => v.id === view.video_id);
        return {
          ...view,
          video: videoData ? {
            id: videoData.id,
            title: videoData.title,
            thumbnail: videoData.thumbnail,
            channelName: videoData.channel_name,
            channelAvatar: videoData.channel_avatar || "",
            views: videoData.views || "0 visualizações",
            uploadedAt: videoData.uploaded_at || "Recente",
            createdAt: videoData.created_at || undefined,
            duration: videoData.duration || "0:00",
            videoUrl: videoData.video_url,
            description: videoData.description || "",
            channelId: videoData.channel_id || undefined,
            seriesId: videoData.series_id || undefined,
            seasonId: videoData.season_id || undefined,
            episodeNumber: videoData.episode_number || undefined,
            category: videoData.category || "all",
            clientId: videoData.client_id || undefined,
          } : null,
        };
      });

      // Filter out views where video no longer exists
      setHistory(historyWithVideos.filter(h => h.video !== null));
    } catch (error) {
      console.error("Error fetching video history:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [user]);

  const clearHistory = async () => {
    if (!user) return { success: false };

    try {
      const { error } = await supabase
        .from("video_views")
        .delete()
        .eq("user_id", user.id);

      if (error) throw error;

      setHistory([]);
      return { success: true };
    } catch (error) {
      console.error("Error clearing history:", error);
      return { success: false };
    }
  };

  return {
    history,
    isLoading,
    refetch: fetchHistory,
    clearHistory,
  };
};
