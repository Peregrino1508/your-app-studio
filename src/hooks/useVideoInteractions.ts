import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface VideoStats {
  viewCount: number;
  likeCount: number;
  dislikeCount: number;
}

interface UserReaction {
  type: 'like' | 'dislike' | null;
}

export const useVideoInteractions = (videoId: string) => {
  const [stats, setStats] = useState<VideoStats>({ viewCount: 0, likeCount: 0, dislikeCount: 0 });
  const [userReaction, setUserReaction] = useState<UserReaction>({ type: null });
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };
    getUser();
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const { data: video } = await supabase
        .from("videos")
        .select("view_count, like_count, dislike_count")
        .eq("id", videoId)
        .maybeSingle();

      if (video) {
        setStats({
          viewCount: video.view_count || 0,
          likeCount: video.like_count || 0,
          dislikeCount: video.dislike_count || 0,
        });
      }
    } catch (error) {
      console.error("Error fetching video stats:", error);
    }
  }, [videoId]);

  const fetchUserReaction = useCallback(async () => {
    if (!userId) return;
    
    try {
      const { data } = await supabase
        .from("video_reactions")
        .select("reaction_type")
        .eq("video_id", videoId)
        .eq("user_id", userId)
        .maybeSingle();

      setUserReaction({ type: data?.reaction_type as 'like' | 'dislike' | null });
    } catch (error) {
      console.error("Error fetching user reaction:", error);
    }
  }, [videoId, userId]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchStats(), fetchUserReaction()]);
      setIsLoading(false);
    };
    loadData();
  }, [fetchStats, fetchUserReaction]);

  const registerView = useCallback(async () => {
    const sessionId = localStorage.getItem('session_id') || crypto.randomUUID();
    localStorage.setItem('session_id', sessionId);

    try {
      if (userId) {
        // Check if view already exists for this user
        const { data: existing } = await supabase
          .from("video_views")
          .select("id")
          .eq("video_id", videoId)
          .eq("user_id", userId)
          .maybeSingle();
        
        if (!existing) {
          await supabase.from("video_views").insert({ video_id: videoId, user_id: userId });
        }
      } else {
        // Check if view already exists for this session
        const { data: existing } = await supabase
          .from("video_views")
          .select("id")
          .eq("video_id", videoId)
          .eq("session_id", sessionId)
          .maybeSingle();
        
        if (!existing) {
          await supabase.from("video_views").insert({ video_id: videoId, session_id: sessionId });
        }
      }
      await fetchStats();
    } catch (error) {
      console.error("Error registering view:", error);
    }
  }, [videoId, userId, fetchStats]);

  const handleReaction = useCallback(async (type: 'like' | 'dislike') => {
    if (!userId) {
      toast({
        title: "Faça login para reagir",
        description: "Você precisa estar logado para curtir ou descurtir vídeos.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (userReaction.type === type) {
        // Remove reaction
        await supabase
          .from("video_reactions")
          .delete()
          .eq("video_id", videoId)
          .eq("user_id", userId);
        setUserReaction({ type: null });
      } else if (userReaction.type) {
        // Update reaction
        await supabase
          .from("video_reactions")
          .update({ reaction_type: type, updated_at: new Date().toISOString() })
          .eq("video_id", videoId)
          .eq("user_id", userId);
        setUserReaction({ type });
      } else {
        // Insert new reaction
        await supabase
          .from("video_reactions")
          .insert({ video_id: videoId, user_id: userId, reaction_type: type });
        setUserReaction({ type });
      }
      await fetchStats();
    } catch (error) {
      console.error("Error handling reaction:", error);
      toast({
        title: "Erro ao reagir",
        variant: "destructive",
      });
    }
  }, [videoId, userId, userReaction.type, fetchStats]);

  return {
    stats,
    userReaction,
    isLoading,
    registerView,
    handleReaction,
    userId,
  };
};
