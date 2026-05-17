import { useState } from "react";
import { useVideoComments, Comment } from "@/hooks/useVideoComments";
import { useAuth } from "@/hooks/useAuth";
import { MessageCircle, Send, Trash2, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface VideoCommentsProps {
  videoId: string;
}

const VideoComments = ({ videoId }: VideoCommentsProps) => {
  const { comments, isLoading, userId, userEmail, addComment, deleteComment } = useVideoComments(videoId);
  const { isAdmin, isSubadmin } = useAuth();
  const canModerate = isAdmin || isSubadmin;
  const [newComment, setNewComment] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const result = await addComment(newComment);
    if (result.success) {
      setNewComment("");
    }
    setIsSubmitting(false);
  };

  const formatDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: ptBR });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="bg-secondary rounded-xl p-4 space-y-4">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between w-full"
      >
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          <span className="font-medium">{comments.length} comentários</span>
        </div>
        <span className="text-sm text-muted-foreground">
          {isExpanded ? "Ocultar" : "Ver todos"}
        </span>
      </button>

      {/* Comment Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
          <User className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            placeholder={userId ? "Adicione um comentário..." : "Faça login para comentar"}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            disabled={!userId || isSubmitting}
            className="flex-1 bg-background border border-border rounded-full px-4 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!newComment.trim() || !userId || isSubmitting}
            className="p-2 rounded-full bg-primary text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Comments List */}
      {isExpanded && (
        <div className="space-y-4 pt-2">
          {isLoading ? (
            <div className="text-center text-muted-foreground py-4">Carregando...</div>
          ) : comments.length === 0 ? (
            <div className="text-center text-muted-foreground py-4">
              Nenhum comentário ainda. Seja o primeiro!
            </div>
          ) : (
            comments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                isOwner={comment.isOwner || canModerate}
                onDelete={() => deleteComment(comment.id)}
                formatDate={formatDate}
              />
            ))
          )}
        </div>
      )}

      {/* Preview of first comment when collapsed */}
      {!isExpanded && comments.length > 0 && (
        <div className="flex gap-2 items-start">
          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
            <User className="w-3 h-3" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-muted-foreground truncate">
              <span className="font-medium text-foreground">{comments[0].authorName}</span>
              {" "}
              {comments[0].content}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

interface CommentItemProps {
  comment: Comment;
  isOwner: boolean;
  onDelete: () => void;
  formatDate: (date: string) => string;
}

const CommentItem = ({ comment, isOwner, onDelete, formatDate }: CommentItemProps) => {
  return (
    <div className="flex gap-3 group">
      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
        <User className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{comment.authorName}</span>
          <span className="text-xs text-muted-foreground">{formatDate(comment.createdAt)}</span>
        </div>
        <p className="text-sm mt-1 whitespace-pre-wrap break-words">{comment.content}</p>
      </div>
      {isOwner && (
        <button
          onClick={onDelete}
          aria-label="Excluir comentário"
          className="p-2 hover:bg-destructive/20 rounded transition-all flex-shrink-0"
        >
          <Trash2 className="w-4 h-4 text-destructive" />
        </button>
      )}
    </div>
  );
};

export default VideoComments;
