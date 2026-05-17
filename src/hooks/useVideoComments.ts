import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface Comment {
  id: string;
  content: string;
  isOwner: boolean;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export const useVideoComments = (videoId: string) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
      setUserEmail(user?.email || null);
      setIsAuthReady(true);
    };
    getUser();
  }, []);

  const fetchComments = useCallback(async () => {
    try {
      setIsLoading(true);
      // Use the secure RPC function that hides user_id and returns only safe data
      const { data, error } = await supabase.rpc("get_video_comments", {
        p_video_id: videoId
      });

      if (error) throw error;

      const commentsData = (data || []).map((comment: {
        id: string;
        video_id: string;
        content: string;
        created_at: string;
        updated_at: string;
        is_owner: boolean;
        author_name: string;
      }) => ({
        id: comment.id,
        content: comment.content,
        isOwner: comment.is_owner || false,
        authorName: comment.author_name || 'Usuário',
        createdAt: comment.created_at,
        updatedAt: comment.updated_at,
      }));

      setComments(commentsData);
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setIsLoading(false);
    }
  }, [videoId]);

  useEffect(() => {
    if (isAuthReady) {
      fetchComments();
    }
  }, [fetchComments, isAuthReady, userId]);

  const addComment = async (content: string) => {
    if (!userId) {
      toast({
        title: "Faça login para comentar",
        description: "Você precisa estar logado para adicionar comentários.",
        variant: "destructive",
      });
      return { success: false };
    }

    if (!content.trim()) {
      toast({
        title: "Comentário vazio",
        description: "Digite algo para comentar.",
        variant: "destructive",
      });
      return { success: false };
    }

    try {
      const { data, error } = await supabase
        .from("video_comments")
        .insert({ video_id: videoId, user_id: userId, content: content.trim() })
        .select()
        .single();

      if (error) throw error;

      // Fetch profile or client name for display
      const { data: profileData } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("user_id", userId)
        .maybeSingle();

      let displayName = 'Usuário';
      if (profileData?.first_name) {
        displayName = `${profileData.first_name} ${profileData.last_name?.charAt(0) || ''}.`;
      } else {
        const { data: clientData } = await supabase
          .from("clients")
          .select("name")
          .eq("user_id", userId)
          .maybeSingle();
        if (clientData?.name) {
          displayName = clientData.name;
        }
      }

      const newComment: Comment = {
        id: data.id,
        content: data.content,
        isOwner: true, // The user just created it, so they own it
        authorName: displayName,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };

      setComments(prev => [newComment, ...prev]);
      return { success: true };
    } catch (error) {
      console.error("Error adding comment:", error);
      toast({
        title: "Erro ao adicionar comentário",
        variant: "destructive",
      });
      return { success: false };
    }
  };

  const deleteComment = async (commentId: string) => {
    try {
      const { error } = await supabase
        .from("video_comments")
        .delete()
        .eq("id", commentId)
        .eq("user_id", userId);

      if (error) throw error;

      setComments(prev => prev.filter(c => c.id !== commentId));
      toast({ title: "Comentário excluído" });
      return { success: true };
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast({
        title: "Erro ao excluir comentário",
        variant: "destructive",
      });
      return { success: false };
    }
  };

  return {
    comments,
    isLoading,
    userId,
    userEmail,
    addComment,
    deleteComment,
    refetch: fetchComments,
  };
};
