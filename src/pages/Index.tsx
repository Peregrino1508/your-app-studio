import { useState } from "react";
import Header from "@/components/Header";
import CategoryChips from "@/components/CategoryChips";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";
import VideoManager from "@/components/VideoManager";
import BottomNav from "@/components/BottomNav";
import { categories } from "@/data/mockVideos";
import { useVideos } from "@/hooks/useVideos";
import { Video } from "@/types/video";

const Index = () => {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeTab, setActiveTab] = useState("home");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showManager, setShowManager] = useState(false);

  const { videos, addVideo, updateVideo, deleteVideo } = useVideos();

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
      <CategoryChips 
        categories={categories} 
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />
      
      <main className="px-4 py-4">
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setShowManager(!showManager)}
            className="text-sm text-primary hover:underline"
          >
            {showManager ? "Ocultar Gerenciador" : "Gerenciar Vídeos"}
          </button>
        </div>

        {showManager && (
          <VideoManager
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
              Tente buscar por outro termo
            </p>
          </div>
        )}
      </main>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default Index;
