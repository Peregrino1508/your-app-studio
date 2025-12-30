import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface Comment {
  id: string;
  content: string;
  userId: string;
  userEmail: string;
  createdAt: string;
  updatedAt: string;
}

export const useVideoComments = (videoId: string) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
      setUserEmail(user?.email || null);
    };
    getUser();
  }, []);

  const fetchComments = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("video_comments")
        .select("*")
        .eq("video_id", videoId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get user IDs from comments
      const userIds = [...new Set(data?.map(c => c.user_id) || [])];
      
      // Fetch client names for these user IDs
      const { data: clientsData } = await supabase
        .from("clients")
        .select("user_id, name")
        .in("user_id", userIds);

      // Create a map of user_id -> name
      const userNameMap = new Map<string, string>();
      clientsData?.forEach(client => {
        userNameMap.set(client.user_id, client.name);
      });

      const commentsWithName = (data || []).map((comment) => {
        // Get first name from client name or use truncated ID
        const fullName = userNameMap.get(comment.user_id);
        const displayName = fullName 
          ? `${fullName.split(' ')[0]} Falou:` // Get first name + "Falou:"
          : comment.user_id.substring(0, 8) + "...";
        
        return {
          id: comment.id,
          content: comment.content,
          userId: comment.user_id,
          userEmail: displayName,
          createdAt: comment.created_at,
          updatedAt: comment.updated_at,
        };
      });

      setComments(commentsWithName);
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setIsLoading(false);
    }
  }, [videoId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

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

      // Get user's client name
      const { data: clientData } = await supabase
        .from("clients")
        .select("name")
        .eq("user_id", userId)
        .maybeSingle();

      const displayName = clientData?.name 
        ? `${clientData.name.split(' ')[0]} Falou:` 
        : (userEmail || data.user_id.substring(0, 8) + "...");

      const newComment: Comment = {
        id: data.id,
        content: data.content,
        userId: data.user_id,
        userEmail: displayName,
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
