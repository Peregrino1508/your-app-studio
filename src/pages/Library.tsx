import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Loader2, Tv, ChevronRight, Clock, History, Trash2 } from "lucide-react";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";
import { useAuth } from "@/hooks/useAuth";
import { useChannels } from "@/hooks/useChannels";
import { useUserSubscriptions } from "@/hooks/useUserSubscriptions";
import { useVideosDB } from "@/hooks/useVideosDB";
import { useVideoHistory } from "@/hooks/useVideoHistory";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Library = () => {
  const navigate = useNavigate();
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const { user, isLoading: isLoadingAuth } = useAuth();
  const { channels, isLoading: isLoadingChannels } = useChannels();
  const { subscribedChannelIds } = useUserSubscriptions(user?.id);
  const { videos, isLoading: isLoadingVideos } = useVideosDB();
  const { history, isLoading: isLoadingHistory, clearHistory } = useVideoHistory();

  const subscribedChannels = channels.filter(c => subscribedChannelIds.includes(c.id));
  
  const subscribedVideos = videos.filter(v => 
    v.channelId && subscribedChannelIds.includes(v.channelId)
  ).slice(0, 10);

  const registerViewOnClick = async (videoId: string) => {
    try {
      await supabase.from("video_views").insert({
        video_id: videoId,
        user_id: user?.id || null,
        session_id: null,
      });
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
    return <VideoPlayer video={selectedVideo} onBack={handleBackFromPlayer} />;
  }

  const isLoading = isLoadingAuth || isLoadingChannels || isLoadingVideos;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Biblioteca</h1>
        </div>
      </header>

      <main className="px-4 py-4">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : !user ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Tv className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              Faça login para ver sua biblioteca
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Suas inscrições, histórico e vídeos salvos aparecerão aqui
            </p>
            <Button onClick={() => navigate("/auth")}>
              Fazer Login
            </Button>
          </div>
        ) : (
          <Tabs defaultValue="history" className="w-full">
            <TabsList className="w-full mb-4">
              <TabsTrigger value="history" className="flex-1 gap-2">
                <History className="w-4 h-4" />
                Histórico
              </TabsTrigger>
              <TabsTrigger value="subscriptions" className="flex-1 gap-2">
                <Tv className="w-4 h-4" />
                Inscrições
              </TabsTrigger>
            </TabsList>

            {/* History Tab */}
            <TabsContent value="history" className="space-y-4">
              {isLoadingHistory ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : history.length > 0 ? (
                <>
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
                          <p className="text-xs text-muted-foreground">
                            {item.video.channelName}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Assistido {formatDate(item.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-12 bg-secondary/50 rounded-lg">
                  <History className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="font-medium mb-1">Nenhum vídeo no histórico</p>
                  <p className="text-sm text-muted-foreground">
                    Os vídeos que você assistir aparecerão aqui
                  </p>
                </div>
              )}
            </TabsContent>

            {/* Subscriptions Tab */}
            <TabsContent value="subscriptions" className="space-y-6">
              {/* Subscribed Channels Section */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Tv className="w-5 h-5 text-muted-foreground" />
                    <h2 className="font-semibold">Canais Inscritos</h2>
                  </div>
                  {subscribedChannels.length > 0 && (
                    <span className="text-sm text-muted-foreground">
                      {subscribedChannels.length} canal(is)
                    </span>
                  )}
                </div>

                {subscribedChannels.length > 0 ? (
                  <div className="space-y-2">
                    {subscribedChannels.map((channel) => (
                      <div
                        key={channel.id}
                        className="flex items-center gap-3 p-3 rounded-lg bg-secondary hover:bg-accent transition-colors cursor-pointer"
                      >
                        {channel.avatar_url ? (
                          <img
                            src={channel.avatar_url}
                            alt={channel.name}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                            <Tv className="w-6 h-6 text-primary" />
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="font-medium">{channel.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {channel.subscriber_count || 0} inscritos
                          </p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-secondary/50 rounded-lg">
                    <p className="text-muted-foreground">
                      Você ainda não está inscrito em nenhum canal
                    </p>
                  </div>
                )}
              </section>

              {/* Recent Videos from Subscriptions */}
              {subscribedVideos.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="w-5 h-5 text-muted-foreground" />
                    <h2 className="font-semibold">Recentes das Inscrições</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {subscribedVideos.map((video) => (
                      <VideoCard key={video.id} video={video} onClick={handleVideoClick} />
                    ))}
                  </div>
                </section>
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
};

export default Library;
