import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Loader2, Tv, ChevronRight, Clock } from "lucide-react";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";
import { useAuth } from "@/hooks/useAuth";
import { useChannels } from "@/hooks/useChannels";
import { useUserSubscriptions } from "@/hooks/useUserSubscriptions";
import { useVideosDB } from "@/hooks/useVideosDB";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

const Subscriptions = () => {
  const navigate = useNavigate();
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const { user, isLoading: isLoadingAuth } = useAuth();
  const { channels, isLoading: isLoadingChannels } = useChannels();
  const { subscribedChannelIds } = useUserSubscriptions(user?.id);
  const { videos, isLoading: isLoadingVideos } = useVideosDB();

  const subscribedChannels = channels.filter(c => subscribedChannelIds.includes(c.id));
  
  const subscribedVideos = videos.filter(v => 
    v.channelId && subscribedChannelIds.includes(v.channelId)
  ).slice(0, 10);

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
          <h1 className="text-lg font-semibold">Inscrições</h1>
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
              Faça login para ver suas inscrições
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Os canais que você se inscrever aparecerão aqui
            </p>
            <Button onClick={() => navigate("/auth")}>
              Fazer Login
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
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
                  <Tv className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="font-medium mb-1">Nenhuma inscrição</p>
                  <p className="text-sm text-muted-foreground">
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
          </div>
        )}
      </main>
    </div>
  );
};

export default Subscriptions;
