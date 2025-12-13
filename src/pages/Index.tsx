import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { Video } from "@/types/video";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut, Loader2, Settings, User, Tv } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeTab, setActiveTab] = useState("home");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showManager, setShowManager] = useState(false);
  const [selectedChannelFilter, setSelectedChannelFilter] = useState<string | null>(null);

  const { videos, isLoading: isLoadingVideos, addVideo, updateVideo, deleteVideo } = useVideosDB();
  const { user, isAdmin, isLoading: isLoadingAuth, signOut } = useAuth();
  const { channels } = useChannels();
  const { subscribedChannelIds } = useUserSubscriptions(user?.id);

  // Derive subscribed channels
  const subscribedChannels = channels.filter(c => subscribedChannelIds.includes(c.id));

  const filteredVideos = videos.filter((video) => {
    // Filter by search query
    if (searchQuery) {
      const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
             video.channelName.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
    }
    
    // Filter by selected channel
    if (selectedChannelFilter) {
      return video.channelId === selectedChannelFilter;
    }
    
    return true;
  });

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleVideoClick = (video: Video) => {
    setSelectedVideo(video);
  };

  const handleBackFromPlayer = () => {
    setSelectedVideo(null);
  };

  const handleChannelFilterClick = (channelId: string | null) => {
    setSelectedChannelFilter(channelId);
  };

  // Get user display name from email
  const getUserDisplayName = () => {
    if (!user?.email) return "Usuário";
    const emailName = user.email.split("@")[0];
    return emailName.charAt(0).toUpperCase() + emailName.slice(1);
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
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowManager(!showManager)}
                  className="gap-2"
                >
                  <Settings className="w-4 h-4" />
                  {showManager ? "Ocultar Admin" : "Admin"}
                </Button>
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

      {/* Subscribed Channels - Only show if user is logged in and has subscriptions */}
      {user && subscribedChannels.length > 0 && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <Tv className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Suas Inscrições</span>
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar">
            <button
              onClick={() => handleChannelFilterClick(null)}
              className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                selectedChannelFilter === null
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground hover:bg-accent'
              }`}
            >
              Todos
            </button>
            {subscribedChannels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => handleChannelFilterClick(channel.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                  selectedChannelFilter === channel.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground hover:bg-accent'
                }`}
              >
                {channel.avatar_url && (
                  <img src={channel.avatar_url} alt={channel.name} className="w-5 h-5 rounded-full object-cover" />
                )}
                {channel.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <CategoryChips 
        categories={categories} 
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />
      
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

        {selectedChannelFilter && (
          <p className="text-sm text-muted-foreground mb-4">
            Mostrando vídeos de: {channels.find(c => c.id === selectedChannelFilter)?.name}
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
                  Nenhum vídeo encontrado
                </p>
                <p className="text-sm text-muted-foreground">
                  {videos.length === 0 
                    ? "Nenhum vídeo cadastrado ainda" 
                    : selectedChannelFilter 
                      ? "Nenhum vídeo neste canal ainda"
                      : "Tente buscar por outro termo"}
                </p>
              </div>
            )}
          </>
        )}
      </main>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default Index;