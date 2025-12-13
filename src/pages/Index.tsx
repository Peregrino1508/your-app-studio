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
import { Video } from "@/types/video";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut, Loader2, Settings } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeTab, setActiveTab] = useState("home");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showManager, setShowManager] = useState(false);

  const { videos, isLoading: isLoadingVideos, addVideo, updateVideo, deleteVideo } = useVideosDB();
  const { user, isAdmin, isLoading: isLoadingAuth, signOut } = useAuth();

  const filteredVideos = videos.filter((video) => {
    if (searchQuery) {
      return video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
             video.channelName.toLowerCase().includes(searchQuery.toLowerCase());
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

  if (selectedVideo) {
    return <VideoPlayer video={selectedVideo} onBack={handleBackFromPlayer} />;
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <Header onSearch={handleSearch} />
      
      {/* Auth bar */}
      <div className="px-4 py-2 flex items-center justify-end gap-2 border-b border-border">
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
