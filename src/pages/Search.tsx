import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Search as SearchIcon, ArrowLeft, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import { Input } from "@/components/ui/input";
import VideoCard from "@/components/VideoCard";
import { useVideosDB } from "@/hooks/useVideosDB";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentUserAccess } from "@/hooks/useCurrentUserAccess";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";
import VideoPlayer from "@/components/VideoPlayer";

const Search = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const { videos, isLoading } = useVideosDB();
  const { user, isAdmin } = useAuth();
  const { accessMode, assignedChannelIds } = useCurrentUserAccess();

  // Filter videos based on user access mode
  const accessFilteredVideos = videos.filter((video) => {
    // Admins see all videos
    if (isAdmin) return true;
    
    const videoVisibility = video.visibility || 'public';
    
    // Users with both access see all videos
    if (accessMode === 'both') return true;
    
    // Private only users: see private/channel videos and their assigned channels
    if (accessMode === 'private_only') {
      if (videoVisibility === 'private' || videoVisibility === 'channel') {
        return true;
      }
      // Also check if video's channel is in user's assigned channels
      if (video.channelId && assignedChannelIds.includes(video.channelId)) {
        return true;
      }
      return false;
    }
    
    // Public only users: see only public videos
    if (accessMode === 'public_only') {
      return videoVisibility === 'public';
    }
    
    return true;
  });

  const filteredVideos = searchQuery.trim()
    ? accessFilteredVideos.filter((video) =>
        video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        video.channelName.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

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
    return (
      <VideoPlayer 
        video={selectedVideo} 
        onBack={handleBackFromPlayer}
        allVideos={filteredVideos}
        onVideoChange={async (video) => {
          await registerViewOnClick(video.id);
          setSelectedVideo(video);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Header with Sidebar */}
      <Header onGoHome={() => navigate("/")} hideSearch />
      
      {/* Search Sub-Header */}
      <div className="sticky top-14 z-30 bg-secondary/50 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Pesquisar vídeos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-secondary border-0"
              autoFocus
            />
          </div>
        </div>
      </div>

      <main className="px-4 py-4">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : searchQuery.trim() ? (
          <>
            {filteredVideos.length > 0 ? (
              <>
                <p className="text-sm text-muted-foreground mb-4">
                  {filteredVideos.length} resultado(s) para "{searchQuery}"
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredVideos.map((video) => (
                    <VideoCard key={video.id} video={video} onClick={handleVideoClick} />
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <SearchIcon className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium text-foreground mb-2">
                  Nenhum resultado encontrado
                </p>
                <p className="text-sm text-muted-foreground">
                  Tente buscar por outro termo
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <SearchIcon className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              Pesquisar vídeos
            </p>
            <p className="text-sm text-muted-foreground">
              Digite algo para buscar
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Search;
