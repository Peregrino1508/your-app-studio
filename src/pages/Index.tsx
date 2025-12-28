import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import CategoryChips from "@/components/CategoryChips";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";
import VideoManagerAdmin from "@/components/VideoManagerAdmin";
import BottomNav from "@/components/BottomNav";
import { categories } from "@/data/mockVideos";
import { useVideosDB } from "@/hooks/useVideosDB";
import { useAuth } from "@/hooks/useAuth";
import { useChannels } from "@/hooks/useChannels";
import { useUserSubscriptions } from "@/hooks/useUserSubscriptions";
import { useAllSeries } from "@/hooks/useSeries";
import { Video } from "@/types/video";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { LogIn, LogOut, Loader2, Settings, User, Tv, Film, ChevronLeft, ChevronRight, Users } from "lucide-react";
import PlatformSettings from "@/components/PlatformSettings";
import { useQuery } from "@tanstack/react-query";

const Index = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeTab, setActiveTab] = useState("home");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showManager, setShowManager] = useState(false);
  const [selectedChannelFilter, setSelectedChannelFilter] = useState<string | null>(null);
  const [selectedSeriesFilter, setSelectedSeriesFilter] = useState<string | null>(null);
  const [selectedSeasonFilter, setSelectedSeasonFilter] = useState<string | null>(null);

  const { videos, isLoading: isLoadingVideos, addVideo, updateVideo, deleteVideo } = useVideosDB();
  const { user, isAdmin, isLoading: isLoadingAuth, signOut } = useAuth();
  const { channels } = useChannels();
  const { subscribedChannelIds } = useUserSubscriptions(user?.id);
  const { allSeries, allSeasons } = useAllSeries();

  // Total users count (admin only)
  const { data: totalUsers } = useQuery({
    queryKey: ["total-users-count"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_total_users_count");
      if (error) throw error;
      return data as number;
    },
    enabled: isAdmin,
  });

  // Derive subscribed channels
  const subscribedChannels = channels.filter(c => subscribedChannelIds.includes(c.id));

  // Get series for selected channel
  const channelSeries = selectedChannelFilter 
    ? allSeries.filter(s => s.channel_id === selectedChannelFilter)
    : [];

  // Get seasons for selected series
  const seriesSeasons = selectedSeriesFilter
    ? allSeasons.filter(s => s.series_id === selectedSeriesFilter)
    : [];

  const filteredVideos = videos.filter((video) => {
    // Filter by search query
    if (searchQuery) {
      const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
             video.channelName.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
    }
    
    // Filter by category (only when not in channel/series navigation)
    if (!selectedChannelFilter && selectedCategory !== "all") {
      if (video.category !== selectedCategory) return false;
    }
    
    // Filter by selected channel
    if (selectedChannelFilter && video.channelId !== selectedChannelFilter) {
      return false;
    }

    // Filter by selected series
    if (selectedSeriesFilter && video.seriesId !== selectedSeriesFilter) {
      return false;
    }

    // Filter by selected season
    if (selectedSeasonFilter && video.seasonId !== selectedSeasonFilter) {
      return false;
    }
    
    return true;
  }).sort((a, b) => {
    // Sort by episode number if both have it
    if (a.episodeNumber && b.episodeNumber) {
      return a.episodeNumber - b.episodeNumber;
    }
    return 0;
  });

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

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

  const handleChannelFilterClick = (channelId: string | null) => {
    setSelectedChannelFilter(channelId);
    setSelectedSeriesFilter(null);
    setSelectedSeasonFilter(null);
  };

  const handleSeriesFilterClick = (seriesId: string | null) => {
    setSelectedSeriesFilter(seriesId);
    setSelectedSeasonFilter(null);
  };

  const handleSeasonFilterClick = (seasonId: string | null) => {
    setSelectedSeasonFilter(seasonId);
  };

  const handleBackToChannels = () => {
    setSelectedChannelFilter(null);
    setSelectedSeriesFilter(null);
    setSelectedSeasonFilter(null);
  };

  const handleBackToSeries = () => {
    setSelectedSeriesFilter(null);
    setSelectedSeasonFilter(null);
  };

  // Get user display name from email
  const getUserDisplayName = () => {
    if (!user?.email) return "Usuário";
    const emailName = user.email.split("@")[0];
    return emailName.charAt(0).toUpperCase() + emailName.slice(1);
  };

  const getSelectedSeriesName = () => {
    return allSeries.find(s => s.id === selectedSeriesFilter)?.name || "";
  };

  const getSelectedChannelName = () => {
    return channels.find(c => c.id === selectedChannelFilter)?.name || "";
  };

  if (selectedVideo) {
    return <VideoPlayer video={selectedVideo} onBack={handleBackFromPlayer} />;
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <Header onSearch={handleSearch} />
      
      {/* Auth bar */}
      <div className="px-4 py-2 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2">
          {user && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="w-4 h-4" />
              <span className="font-medium text-foreground">{getUserDisplayName()}</span>
              <span className="text-xs">(Seu Canal)</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isLoadingAuth ? (
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          ) : user ? (
            <>
              {isAdmin && (
                <>
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-secondary text-sm">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{totalUsers ?? 0}</span>
                    <span className="text-muted-foreground">usuários</span>
                  </div>
                  <PlatformSettings />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowManager(!showManager)}
                    className="gap-2"
                  >
                    <Settings className="w-4 h-4" />
                    {showManager ? "Ocultar Admin" : "Admin"}
                  </Button>
                </>
              )}
              <Button variant="ghost" size="sm" onClick={signOut} className="gap-2">
                <LogOut className="w-4 h-4" />
                Sair
              </Button>
            </>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => navigate("/auth")} className="gap-2">
              <LogIn className="w-4 h-4" />
              Entrar
            </Button>
          )}
        </div>
      </div>

      {/* Subscribed Channels Navigation */}
      {user && subscribedChannels.length > 0 && !selectedChannelFilter && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <Tv className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Suas Inscrições</span>
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar">
            {subscribedChannels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => handleChannelFilterClick(channel.id)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors bg-secondary text-foreground hover:bg-accent"
              >
                {channel.avatar_url && (
                  <img src={channel.avatar_url} alt={channel.name} className="w-5 h-5 rounded-full object-cover" />
                )}
                {channel.name}
                <ChevronRight className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Series Navigation - Show when channel is selected */}
      {selectedChannelFilter && !selectedSeriesFilter && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <button onClick={handleBackToChannels} className="p-1 hover:bg-accent rounded-full transition-colors">
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </button>
            <Film className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">
              {getSelectedChannelName()} - Novelas/Séries
            </span>
          </div>
          {channelSeries.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto hide-scrollbar">
              <button
                onClick={() => handleSeriesFilterClick(null)}
                className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                  selectedSeriesFilter === null
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground hover:bg-accent'
                }`}
              >
                Todos
              </button>
              {channelSeries.map((series) => (
                <button
                  key={series.id}
                  onClick={() => handleSeriesFilterClick(series.id)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors bg-secondary text-foreground hover:bg-accent"
                >
                  {series.thumbnail_url && (
                    <img src={series.thumbnail_url} alt={series.name} className="w-5 h-5 rounded object-cover" />
                  )}
                  {series.name}
                  <ChevronRight className="w-4 h-4" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma série neste canal ainda.</p>
          )}
        </div>
      )}

      {/* Seasons Navigation - Show when series is selected */}
      {selectedSeriesFilter && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <button onClick={handleBackToSeries} className="p-1 hover:bg-accent rounded-full transition-colors">
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </button>
            <Film className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">
              {getSelectedSeriesName()} - Temporadas
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar">
            <button
              onClick={() => handleSeasonFilterClick(null)}
              className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                selectedSeasonFilter === null
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground hover:bg-accent'
              }`}
            >
              Todas
            </button>
            {seriesSeasons.map((season) => (
              <button
                key={season.id}
                onClick={() => handleSeasonFilterClick(season.id)}
                className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                  selectedSeasonFilter === season.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground hover:bg-accent'
                }`}
              >
                T{season.season_number}{season.name && ` - ${season.name}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {!selectedChannelFilter && (
        <CategoryChips 
          categories={categories} 
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
      )}
      
      <main className="px-4 py-4">
        {isAdmin && showManager && (
          <VideoManagerAdmin
            videos={videos}
            onAddVideo={addVideo}
            onUpdateVideo={updateVideo}
            onDeleteVideo={deleteVideo}
          />
        )}

        {searchQuery && (
          <p className="text-sm text-muted-foreground mb-4">
            Resultados para "{searchQuery}"
          </p>
        )}

        {isLoadingVideos ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredVideos.map((video, index) => (
                <div 
                  key={video.id}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <VideoCard video={video} onClick={handleVideoClick} />
                </div>
              ))}
            </div>

            {filteredVideos.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <p className="text-lg font-medium text-foreground mb-2">
                  Nenhum capítulo encontrado
                </p>
                <p className="text-sm text-muted-foreground">
                  {videos.length === 0 
                    ? "Nenhum vídeo cadastrado ainda" 
                    : selectedSeriesFilter 
                      ? "Nenhum capítulo nesta temporada ainda"
                      : selectedChannelFilter
                        ? "Nenhum vídeo neste canal ainda"
                        : "Tente buscar por outro termo"}
                </p>
              </div>
            )}
          </>
        )}
      </main>

      <BottomNav activeTab="home" onTabChange={(tab) => {
        if (tab === "shorts") navigate("/search");
        else if (tab === "create") navigate("/create");
        else if (tab === "subscriptions") navigate("/library");
        else if (tab === "profile") navigate("/profile");
      }} />
    </div>
  );
};

export default Index;