import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";

const formatViewCount = (count: number): string => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M visualizações`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K visualizações`;
  }
  return `${count} visualizações`;
};

const mapDbVideoToVideo = (dbVideo: any): Video => {
  // Usa a thumbnail da série se disponível, senão usa a thumbnail do vídeo
  const thumbnail = dbVideo.series?.thumbnail_url || dbVideo.thumbnail;
  
  // Prioriza o avatar do canal (atualizado) sobre o avatar armazenado no vídeo
  const channelAvatar = dbVideo.channel?.avatar_url || dbVideo.channel_avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop";
  
  return {
    id: dbVideo.id,
    title: dbVideo.title,
    thumbnail,
    channelName: dbVideo.channel_name,
    channelAvatar,
    views: formatViewCount(dbVideo.view_count || 0),
    uploadedAt: dbVideo.uploaded_at || "Agora",
    createdAt: dbVideo.created_at || undefined,
    duration: dbVideo.duration || "0:00",
    videoUrl: dbVideo.video_url,
    channelId: dbVideo.channel_id || undefined,
    seriesId: dbVideo.series_id || undefined,
    seasonId: dbVideo.season_id || undefined,
    episodeNumber: dbVideo.episode_number || undefined,
    description: dbVideo.description || undefined,
    seriesName: dbVideo.series?.name || undefined,
    seasonName: dbVideo.season?.name || dbVideo.season?.season_number ? `Temporada ${dbVideo.season?.season_number}` : undefined,
    category: dbVideo.category || "all",
    clientId: dbVideo.client_id || undefined,
    visibility: dbVideo.visibility || 'channel',
    channelVisibility: dbVideo.channel?.visibility || undefined,
    fileSize: dbVideo.file_size || undefined,
  };
};

export const useVideosDB = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchVideos = async () => {
    try {
      const { data, error } = await supabase
        .from("videos")
        .select(`
          *,
          series:series_id(name, thumbnail_url),
          season:season_id(name, season_number),
          channel:channel_id(avatar_url, visibility)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setVideos((data || []).map(mapDbVideoToVideo));
    } catch (error) {
      console.error("Error fetching videos:", error);
      toast({
        title: "Erro ao carregar vídeos",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();

    // Subscribe to realtime updates for view counts
    const channel = supabase
      .channel('videos-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'videos'
        },
        (payload) => {
          // Update the specific video with new view count
          setVideos((prev) =>
            prev.map((v) =>
              v.id === payload.new.id
                ? { ...v, views: formatViewCount(payload.new.view_count || 0) }
                : v
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const addVideo = async (video: Omit<Video, "id">) => {
    try {
      const { data, error } = await supabase
        .from("videos")
        .insert({
          title: video.title,
          thumbnail: video.thumbnail,
          channel_name: video.channelName,
          channel_avatar: video.channelAvatar,
          views: video.views,
          uploaded_at: video.uploadedAt,
          duration: video.duration,
          video_url: video.videoUrl,
          channel_id: video.channelId || null,
          series_id: video.seriesId || null,
          season_id: video.seasonId || null,
          episode_number: video.episodeNumber || null,
          description: video.description || null,
          category: video.category || "all",
          client_id: video.clientId || null,
          visibility: video.visibility || 'channel',
          file_size: video.fileSize || null,
        })
        .select(`
          *,
          series:series_id(name, thumbnail_url),
          season:season_id(name, season_number),
          channel:channel_id(avatar_url, visibility)
        `)
        .single();

      if (error) throw error;

      setVideos((prev) => [mapDbVideoToVideo(data), ...prev]);
      return { success: true };
    } catch (error: any) {
      console.error("Error adding video:", error);
      return { success: false, error: error.message };
    }
  };

  const updateVideo = async (video: Video) => {
    try {
      // Explicitly set client_id to null when moving to public area
      const clientIdValue = video.clientId === undefined ? null : video.clientId;
      
      const { error } = await supabase
        .from("videos")
        .update({
          title: video.title,
          thumbnail: video.thumbnail,
          channel_name: video.channelName,
          channel_avatar: video.channelAvatar,
          duration: video.duration,
          video_url: video.videoUrl,
          channel_id: video.channelId || null,
          series_id: video.seriesId || null,
          season_id: video.seasonId || null,
          episode_number: video.episodeNumber || null,
          description: video.description || null,
          category: video.category || "all",
          client_id: clientIdValue,
          visibility: video.visibility || 'channel',
          file_size: video.fileSize || null,
        })
        .eq("id", video.id);

      if (error) throw error;

      // Update local state with the correct clientId value
      const updatedVideo = { ...video, clientId: clientIdValue || undefined };
      setVideos((prev) =>
        prev.map((v) => (v.id === video.id ? updatedVideo : v))
      );
      return { success: true };
    } catch (error: any) {
      console.error("Error updating video:", error);
      return { success: false, error: error.message };
    }
  };

  const deleteVideo = async (id: string) => {
    try {
      const { error } = await supabase
        .from("videos")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setVideos((prev) => prev.filter((v) => v.id !== id));
      return { success: true };
    } catch (error: any) {
      console.error("Error deleting video:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    videos,
    isLoading,
    addVideo,
    updateVideo,
    deleteVideo,
    refetch: fetchVideos,
  };
};
