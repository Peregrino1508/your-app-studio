import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Loader2, History as HistoryIcon, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import VideoPlayer from "@/components/VideoPlayer";
import { useAuth } from "@/hooks/useAuth";
import { useVideoHistory } from "@/hooks/useVideoHistory";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

const History = () => {
  const navigate = useNavigate();
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const { user, isLoading: isLoadingAuth } = useAuth();
  const { history, isLoading: isLoadingHistory, clearHistory, refetch } = useVideoHistory();

  const registerViewOnClick = async (videoId: string) => {
    if (!user?.id) return; // Only count views for logged-in users
    
    try {
      // Use upsert to avoid duplicate views - only 1 view per user per video
      const { error } = await supabase.from("video_views").upsert(
        {
          video_id: videoId,
          user_id: user.id,
          session_id: null,
        },
        {
          onConflict: 'video_id,user_id',
          ignoreDuplicates: true,
        }
      );
      
      if (error && !error.message.includes('duplicate')) {
        console.error("Erro ao registrar visualização:", error);
      }
    } catch (error) {
      console.error("Erro ao registrar visualização:", error);
    }
  };

  const handleVideoClick = async (video: Video) => {
    if (!user) {
      toast({
        title: "Login necessário",
        description: "Você precisa fazer login para assistir aos vídeos.",
      });
      navigate("/auth");
      return;
    }

    await registerViewOnClick(video.id);
    setSelectedVideo(video);
  };

  const handleBackFromPlayer = () => {
    setSelectedVideo(null);
    refetch();
  };

  const handleClearHistory = async () => {
    if (!confirm("Tem certeza que deseja limpar todo o histórico?")) return;
    
    const result = await clearHistory();
    if (result.success) {
      toast({ title: "Histórico limpo com sucesso!" });
    } else {
      toast({ 
        title: "Erro ao limpar histórico", 
        variant: "destructive" 
      });
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Agora mesmo";
    if (diffMins < 60) return `${diffMins} min atrás`;
    if (diffHours < 24) return `${diffHours}h atrás`;
    if (diffDays < 7) return `${diffDays} dia${diffDays > 1 ? 's' : ''} atrás`;
    
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  if (selectedVideo) {
    const historyVideos = history.filter(h => h.video).map(h => h.video!);
    return (
      <VideoPlayer 
        video={selectedVideo} 
        onBack={handleBackFromPlayer}
        allVideos={historyVideos}
        onVideoChange={async (video) => {
          await registerViewOnClick(video.id);
          setSelectedVideo(video);
        }}
      />
    );
  }

  const isLoading = isLoadingAuth || isLoadingHistory;

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Header with Sidebar */}
      <Header onGoHome={() => navigate("/")} />
      
      {/* Sub-header with back button */}
      <div className="sticky top-14 z-30 bg-secondary/50 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Histórico</h1>
        </div>
      </div>

      <main className="px-4 py-4">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : !user ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <HistoryIcon className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              Faça login para ver seu histórico
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Os vídeos que você assistir aparecerão aqui
            </p>
            <Button onClick={() => navigate("/auth")}>
              Fazer Login
            </Button>
          </div>
        ) : history.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {history.length} vídeo{history.length !== 1 ? 's' : ''} assistido{history.length !== 1 ? 's' : ''}
              </p>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleClearHistory}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Limpar
              </Button>
            </div>
            <div className="space-y-3">
              {history.map((item) => item.video && (
                <div 
                  key={item.id}
                  className="flex gap-3 p-2 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                  onClick={() => handleVideoClick(item.video!)}
                >
                  <div className="relative w-40 flex-shrink-0">
                    <img 
                      src={item.video.thumbnail} 
                      alt={item.video.title}
                      className="w-full aspect-video object-cover rounded-lg"
                    />
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                      {item.video.duration}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm line-clamp-2 mb-1">
                      {item.video.title}
                    </h3>
                    <p 
                      className={`text-xs text-muted-foreground ${item.video.channelId ? 'cursor-pointer hover:text-foreground transition-colors' : ''}`}
                      onClick={(e) => {
                        if (item.video?.channelId) {
                          e.stopPropagation();
                          navigate(`/channel/${item.video.channelId}`);
                        }
                      }}
                    >
                      {item.video.channelName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Assistido {formatDate(item.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 bg-secondary/50 rounded-lg">
            <HistoryIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium mb-1">Nenhum vídeo no histórico</p>
            <p className="text-sm text-muted-foreground">
              Os vídeos que você assistir aparecerão aqui
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default History;
