import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Search as SearchIcon, ArrowLeft, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import { Input } from "@/components/ui/input";
import VideoCard from "@/components/VideoCard";
import { useVideosDB } from "@/hooks/useVideosDB";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentClient } from "@/hooks/useClients";
import { useCurrentUserAccess } from "@/hooks/useCurrentUserAccess";
import { useChannels } from "@/hooks/useChannels";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";
import VideoPlayer from "@/components/VideoPlayer";

const Search = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const { videos, isLoading } = useVideosDB();
  const { user, isAdmin } = useAuth();
  const { currentClient } = useCurrentClient();
  const { assignedChannelIds } = useCurrentUserAccess();
  const { channels } = useChannels();
  
  // Load clientViewMode from localStorage (synced with Index.tsx)
  const [clientViewMode, setClientViewMode] = useState<'private' | 'public' | 'both'>(() => {
    const saved = localStorage.getItem('clientViewMode');
    return (saved === 'private' || saved === 'public' || saved === 'both') ? saved : 'private';
  });

  // Listen for localStorage changes from Index.tsx
  useEffect(() => {
    const handleStorageChange = () => {
      const saved = localStorage.getItem('clientViewMode');
      if (saved === 'private' || saved === 'public' || saved === 'both') {
        setClientViewMode(saved);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Helper to get effective video visibility (same logic as Index.tsx)
  const getEffectiveVisibility = (video: Video) => {
    const videoChannel = channels.find(c => c.id === video.channelId);
    let channelVisibility = videoChannel?.visibility || 'public';
    
    // Map complex visibility to simple area visibility for the UI logic
    if (channelVisibility === 'user_specific_public') channelVisibility = 'public';
    else if (channelVisibility === 'user_specific_private' || channelVisibility === 'user_specific') channelVisibility = 'private';
    else if (channelVisibility === 'user_specific_both') channelVisibility = 'both';

    // If video has its own visibility set, use it; otherwise inherit from channel
    if (video.visibility && video.visibility !== 'channel') {
      return video.visibility;
    }
    return channelVisibility;
  };

  const isFromUserSpecificChannel = (video: Video) => {
    if (!video.channelId) return false;
    const channel = channels.find(c => c.id === video.channelId);
    return channel?.visibility?.startsWith('user_specific');
  };

  const isAssignedToVideoChannel = (video: Video) => {
    if (!video.channelId) return false;
    return assignedChannelIds.includes(video.channelId);
  };

  // Filter videos based on user type and selected view mode (same logic as Index.tsx)
  const accessFilteredVideos = videos.filter((video) => {
    // Admin viewing
    if (isAdmin && !currentClient) {
      if (clientViewMode === 'both') {
        return true;
      } else if (clientViewMode === 'private') {
        if (isFromUserSpecificChannel(video)) return true;
        const visibility = getEffectiveVisibility(video);
        return visibility === 'private' || visibility === 'both';
      } else {
        if (isFromUserSpecificChannel(video)) return false;
        const visibility = getEffectiveVisibility(video);
        return visibility === 'public' || visibility === 'both';
      }
    }
    
    // Client or user specific assignments
    const userSpecificForMe = isFromUserSpecificChannel(video) && isAssignedToVideoChannel(video);
    
    // Client viewing
    if (currentClient) {
      const accessMode = currentClient.access_mode;
      
      if (accessMode === 'private_only') {
        if (userSpecificForMe) return true;
        const visibility = getEffectiveVisibility(video);
        return !isFromUserSpecificChannel(video) && (video.clientId === currentClient.id || visibility === 'private' || visibility === 'both');
      }
      
      if (accessMode === 'public_only') {
        if (userSpecificForMe) return true;
        const visibility = getEffectiveVisibility(video);
        return !isFromUserSpecificChannel(video) && (visibility === 'public' || visibility === 'both');
      }
      
      if (clientViewMode === 'private') {
        if (userSpecificForMe) return true;
        const visibility = getEffectiveVisibility(video);
        return !isFromUserSpecificChannel(video) && (video.clientId === currentClient.id || visibility === 'private' || visibility === 'both');
      } else {
        if (userSpecificForMe) return true;
        const visibility = getEffectiveVisibility(video);
        return !isFromUserSpecificChannel(video) && (visibility === 'public' || visibility === 'both');
      }
    }
    
    // Regular user
    if (userSpecificForMe) return true;
    
    const visibility = getEffectiveVisibility(video);
    return !isFromUserSpecificChannel(video) && (visibility === 'public' || visibility === 'both');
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
