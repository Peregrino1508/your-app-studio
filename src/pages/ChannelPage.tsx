import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Loader2, Tv, Play, User, Settings, LogOut, Bell, HelpCircle } from "lucide-react";
import Header from "@/components/Header";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";
import UserSettingsDialog from "@/components/UserSettingsDialog";
import { useAuth } from "@/hooks/useAuth";
import { useChannels, Channel } from "@/hooks/useChannels";
import { useVideosDB } from "@/hooks/useVideosDB";
import { useChannelSubscription } from "@/hooks/useChannelSubscription";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ChannelPage = () => {
  const navigate = useNavigate();
  const { channelId } = useParams<{ channelId: string }>();
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [activeTab, setActiveTab] = useState<"inicio" | "videos" | "voce">("inicio");
  const { user, isLoading: isLoadingAuth } = useAuth();
  const { channels, isLoading: isLoadingChannels } = useChannels();
  const { videos, isLoading: isLoadingVideos } = useVideosDB();
  const { isSubscribed, toggleSubscription, isLoading: isLoadingSubscription } = useChannelSubscription(channelId || "", user?.id);

  const channel = channels.find(c => c.id === channelId);
  
  // Filter videos that belong to this channel
  const channelVideos = videos.filter(v => v.channelId === channelId);

  const registerViewOnClick = async (videoId: string) => {
    if (!user?.id) return;
    
    try {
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header onGoHome={() => navigate("/")} />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="min-h-screen bg-background">
        <Header onGoHome={() => navigate("/")} />
        <div className="sticky top-14 z-30 bg-background border-b border-border">
          <div className="flex items-center gap-3 px-4 py-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-accent rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold">Canal não encontrado</h1>
          </div>
        </div>
        <main className="flex flex-col items-center justify-center py-20 text-center px-4">
          <Tv className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-lg font-medium text-foreground mb-2">
            Canal não encontrado
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            O canal que você está procurando não existe ou foi removido.
          </p>
          <Button onClick={() => navigate("/subscriptions")}>
            Voltar para Inscrições
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Header with Sidebar */}
      <Header onGoHome={() => navigate("/")} />
      
      {/* Back Button + Channel Title */}
      <div className="sticky top-14 z-30 bg-secondary/50 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold truncate">{channel.name}</h1>
        </div>
      </div>

      {/* Channel Banner/Info */}
      <div className="bg-gradient-to-b from-secondary/80 to-secondary/30">
        <div className="px-4 py-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            {/* Channel Avatar */}
            {channel.avatar_url ? (
              <img
                src={channel.avatar_url}
                alt={channel.name}
                className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-background shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-primary/10 flex items-center justify-center border-4 border-background shadow-lg">
                <Tv className="w-12 h-12 sm:w-16 sm:h-16 text-primary" />
              </div>
            )}
            
            {/* Channel Info */}
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-xl sm:text-2xl font-bold mb-1">{channel.name}</h2>
              <p className="text-sm text-muted-foreground mb-2">
                {channel.subscriber_count || 0} inscritos • {channelVideos.length} vídeos
              </p>
              {channel.description && (
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                  {channel.description}
                </p>
              )}
              
              {/* Subscribe Button */}
              {user && (
                <Button
                  variant={isSubscribed ? "secondary" : "default"}
                  size="sm"
                  onClick={toggleSubscription}
                  disabled={isLoadingSubscription}
                  className="min-w-[100px]"
                >
                  {isLoadingSubscription ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isSubscribed ? (
                    "Inscrito"
                  ) : (
                    "Inscrever-se"
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border bg-secondary/20">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "inicio" | "videos" | "voce")} className="w-full">
          <TabsList className="w-full justify-start rounded-none bg-transparent border-none h-auto p-0 px-4">
            <TabsTrigger 
              value="inicio" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3 text-sm font-medium"
            >
              Início
            </TabsTrigger>
            <TabsTrigger 
              value="videos" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3 text-sm font-medium"
            >
              Vídeos
            </TabsTrigger>
            {user && (
              <TabsTrigger 
                value="voce" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3 text-sm font-medium"
              >
                Você
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>
      </div>

      {/* Content */}
      <main className="px-4 py-4">
        {activeTab === "inicio" && (
          <div className="space-y-6">
            {channelVideos.length > 0 ? (
              <>
                <div className="flex items-center gap-2">
                  <Play className="w-5 h-5 text-muted-foreground" />
                  <h3 className="font-semibold">Para você</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {channelVideos.slice(0, 8).map((video) => (
                    <VideoCard key={video.id} video={video} onClick={handleVideoClick} />
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <Tv className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium mb-1">Nenhum vídeo disponível</p>
                <p className="text-sm text-muted-foreground">
                  Este canal ainda não possui vídeos publicados.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "videos" && (
          <div className="space-y-4">
            {channelVideos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {channelVideos.map((video) => (
                  <VideoCard key={video.id} video={video} onClick={handleVideoClick} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Tv className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium mb-1">Nenhum vídeo</p>
                <p className="text-sm text-muted-foreground">
                  Este canal ainda não possui vídeos publicados.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "voce" && user && (
          <div className="space-y-4">
            {/* User Profile Header */}
            <div className="flex items-center gap-3 p-3 bg-card border border-border rounded-lg">
              <div className="w-14 h-14 bg-primary rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-primary-foreground">
                  {user.email?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-foreground text-lg">{user.email?.split("@")[0] || "Usuário"}</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>

            {/* Menu Options */}
            <div className="bg-card border border-border rounded-lg divide-y divide-border">
              {/* Seu canal */}
              <button
                onClick={() => navigate("/")}
                className="w-full flex items-center gap-4 p-4 hover:bg-accent/50 transition-colors text-left"
              >
                <User className="w-5 h-5 text-muted-foreground" />
                <span className="text-foreground">Seu canal</span>
              </button>

              {/* Configurações - Opens the UserSettingsDialog */}
              <div className="w-full flex items-center gap-4 p-4 hover:bg-accent/50 transition-colors">
                <Settings className="w-5 h-5 text-muted-foreground" />
                <span className="text-foreground flex-1">Configurações</span>
                <UserSettingsDialog 
                  userId={user.id} 
                  userEmail={user.email || ""} 
                />
              </div>

              {/* Notificações */}
              <button
                onClick={() => {
                  toast({
                    title: "Em breve",
                    description: "Funcionalidade de notificações em desenvolvimento.",
                  });
                }}
                className="w-full flex items-center gap-4 p-4 hover:bg-accent/50 transition-colors text-left"
              >
                <Bell className="w-5 h-5 text-muted-foreground" />
                <span className="text-foreground">Notificações</span>
              </button>

              {/* Ajuda e feedback */}
              <button
                onClick={() => {
                  toast({
                    title: "Em breve",
                    description: "Funcionalidade de ajuda em desenvolvimento.",
                  });
                }}
                className="w-full flex items-center gap-4 p-4 hover:bg-accent/50 transition-colors text-left"
              >
                <HelpCircle className="w-5 h-5 text-muted-foreground" />
                <span className="text-foreground">Ajuda e feedback</span>
              </button>
            </div>

            {/* Logout Button */}
            <Button
              variant="outline"
              className="w-full justify-start gap-4 h-12"
              onClick={async () => {
                await supabase.auth.signOut();
                navigate("/");
                toast({
                  title: "Desconectado",
                  description: "Você saiu da sua conta.",
                });
              }}
            >
              <LogOut className="w-5 h-5" />
              Sair da conta
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default ChannelPage;
