import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import CategoryChips from "@/components/CategoryChips";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";
import VideoManagerAdmin from "@/components/VideoManagerAdmin";
import BannerSettings from "@/components/BannerSettings";
import BannerCarousel from "@/components/BannerCarousel";
import UserSettingsDialog from "@/components/UserSettingsDialog";
import { MfaSetup } from "@/components/MfaSetup";
import { MfaVerify } from "@/components/MfaVerify";

import { categories } from "@/data/mockVideos";
import { useVideosDB } from "@/hooks/useVideosDB";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useAuth } from "@/hooks/useAuth";
import { useChannels } from "@/hooks/useChannels";
import { useUserSubscriptions } from "@/hooks/useUserSubscriptions";
import { useMostWatchedChannels } from "@/hooks/useMostWatchedChannels";
import { useAllSeries } from "@/hooks/useSeries";
import { useCurrentClient } from "@/hooks/useClients";
import { useCurrentUserAccess } from "@/hooks/useCurrentUserAccess";
import { Video } from "@/types/video";
import { toast } from "@/hooks/use-toast";
import { Loader2, Tv, Film, ChevronLeft, ChevronRight, Lock, Globe, Layers, ImageIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PendingApproval from "@/pages/PendingApproval";

const Index = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [initialVideoId, setInitialVideoId] = useState<string | null>(searchParams.get('video'));
  const [searchQuery, setSearchQuery] = useState("");
  const [showManager, setShowManager] = useState(searchParams.get('manage') === 'true');
  const [selectedChannelFilter, setSelectedChannelFilter] = useState<string | null>(null);
  const [selectedSeriesFilter, setSelectedSeriesFilter] = useState<string | null>(null);
  const [selectedSeasonFilter, setSelectedSeasonFilter] = useState<string | null>(null);
  const [adminSelectedClientId, setAdminSelectedClientId] = useState<string | null>(
    searchParams.get('client') || null
  );
  const [clientViewMode, setClientViewMode] = useState<'private' | 'public' | 'both'>(() => {
    // Load from localStorage to persist across navigation
    const saved = localStorage.getItem('clientViewMode');
    return (saved === 'private' || saved === 'public' || saved === 'both') ? saved : 'private';
  });

  // Persist clientViewMode to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('clientViewMode', clientViewMode);
  }, [clientViewMode]);

  // Handle URL params to open manager and select client
  useEffect(() => {
    const manageParam = searchParams.get('manage');
    const showAdminParam = searchParams.get('showAdmin');
    
    if (manageParam === 'true' || showAdminParam === 'true') {
      // Fechar o vídeo atual se estiver aberto
      setSelectedVideo(null);
      setInitialVideoId(null);
      // Abrir o painel admin
      setShowManager(true);
      const clientParam = searchParams.get('client');
      if (clientParam) {
        setAdminSelectedClientId(clientParam);
      }
      // Clean up URL params
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const { videos, isLoading: isLoadingVideos, addVideo, updateVideo, deleteVideo } = useVideosDB();
  const { settings: appSettings } = useAppSettings();
  const { user, isAdmin, isApproved, isLoading: isAuthLoading, mfaEnrolled, mfaVerified, refreshMfaStatus, setMfaAsVerified } = useAuth();
  const { channels } = useChannels();
  const { subscribedChannelIds } = useUserSubscriptions(user?.id);
  const { topChannelIds } = useMostWatchedChannels(user?.id, subscribedChannelIds);
  const { allSeries, allSeasons } = useAllSeries();
  const { currentClient, isLoading: isLoadingClient } = useCurrentClient();
  const { accessMode: userAccessMode, assignedChannelIds: userAssignedChannelIds, isLoading: isLoadingUserAccess } = useCurrentUserAccess();

  // Load video from URL param on initial load
  useEffect(() => {
    if (initialVideoId && videos.length > 0 && !selectedVideo) {
      const videoFromUrl = videos.find(v => v.id === initialVideoId);
      if (videoFromUrl) {
        setSelectedVideo(videoFromUrl);
      }
    }
  }, [initialVideoId, videos, selectedVideo]);

  const canAccessChannel = (channelId: string) => {
    const channel = channels.find((c) => c.id === channelId);
    if (!channel) return false;
    if (isAdmin && !showManager) return true;
    if (!channel.visibility?.startsWith('user_specific')) return true;
    return userAssignedChannelIds.includes(channelId);
  };

  // Derive top 5 most watched subscribed channels
  const topSubscribedChannels = channels
    .filter((c) => topChannelIds.includes(c.id) && canAccessChannel(c.id))
    .sort((a, b) => topChannelIds.indexOf(a.id) - topChannelIds.indexOf(b.id));

  // Get series for selected channel
  const channelSeries = selectedChannelFilter 
    ? allSeries.filter(s => s.channel_id === selectedChannelFilter)
    : [];

  // Get seasons for selected series
  const seriesSeasons = selectedSeriesFilter
    ? allSeasons.filter(s => s.series_id === selectedSeriesFilter)
    : [];

  // State for admin video view mode (public vs private vs both)
  const [adminVideoViewMode, setAdminVideoViewMode] = useState<'public' | 'private' | 'both' | 'banner'>('public');

  // Helper to get effective video visibility (considers video's own visibility and channel's)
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

  // Helper: is this video from a user_specific channel?
  const isFromUserSpecificChannel = (video: Video) => {
    if (!video.channelId) return false;
    const ch = channels.find(c => c.id === video.channelId);
    return ch?.visibility?.startsWith('user_specific');
  };

  // Helper: is the current user assigned to this user_specific video's channel?
  const isAssignedToVideosChannel = (video: Video) => {
    if (!video.channelId) return false;
    return userAssignedChannelIds.includes(video.channelId);
  };

  // Filter videos for admin panel based on effective visibility
  // Vídeos com 'both' também aparecem nas abas pública e privada para gerenciamento
  const adminPublicVideos = videos.filter(v => {
    const visibility = getEffectiveVisibility(v);
    return visibility === 'public' || visibility === 'both';
  });
  const adminPrivateVideos = videos.filter(v => {
    const visibility = getEffectiveVisibility(v);
    return visibility === 'private' || visibility === 'both';
  });
  const adminBothVideos = videos.filter(v => {
    const visibility = getEffectiveVisibility(v);
    return visibility === 'both';
  });
  

  // Filter videos for user view based on client access_mode, regular user access, or admin status
  const userFilteredVideos = (() => {
    // Shared user specific videos helper
    const userSpecificForMe = videos.filter(v =>
      isFromUserSpecificChannel(v) && isAssignedToVideosChannel(v)
    );
    
    // If user is admin (not viewing manager panel), allow toggle between public/private/both
    if (isAdmin && !showManager) {
      if (clientViewMode === 'both') {
        // Show all videos (public, private, both, and user_specific)
        return videos;
      } else if (clientViewMode === 'private') {
        // Show all private + user_specific videos
        return videos.filter(v => {
          if (isFromUserSpecificChannel(v)) return true;
          const visibility = getEffectiveVisibility(v);
          return visibility === 'private' || visibility === 'both';
        });
      } else {
        // Show all public videos (user_specific channels never appear in public area unless assigned)
        return videos.filter(v => {
          if (isFromUserSpecificChannel(v)) return false;
          const visibility = getEffectiveVisibility(v);
          return visibility === 'public' || visibility === 'both';
        });
      }
    }
    
    // If user is a special client (from clients table)
    if (currentClient) {
      const accessMode = currentClient.access_mode;
      
      // If client can only see private area
      if (accessMode === 'private_only') {
        const own = videos.filter(v => (v.clientId === currentClient.id || getEffectiveVisibility(v) === 'private' || getEffectiveVisibility(v) === 'both') && !isFromUserSpecificChannel(v));
        return [...own, ...userSpecificForMe];
      }
      
      // If client can only see public area
      if (accessMode === 'public_only') {
        const pub = videos.filter(v => {
          if (isFromUserSpecificChannel(v)) return false;
          const visibility = getEffectiveVisibility(v);
          return visibility === 'public' || visibility === 'both';
        });
        return [...pub, ...userSpecificForMe];
      }
      
      // If client can see both (access_mode === 'both')
      if (clientViewMode === 'private') {
        const own = videos.filter(v => (v.clientId === currentClient.id || getEffectiveVisibility(v) === 'private' || getEffectiveVisibility(v) === 'both') && !isFromUserSpecificChannel(v));
        return [...own, ...userSpecificForMe];
      } else {
        const pub = videos.filter(v => {
          if (isFromUserSpecificChannel(v)) return false;
          const visibility = getEffectiveVisibility(v);
          return visibility === 'public' || visibility === 'both';
        });
        return [...pub, ...userSpecificForMe];
      }
    }
    
    // Regular user with access settings
    if (user && !currentClient && userAccessMode) {
      // If user can only see private area
      if (userAccessMode === 'private_only') {
        const own = videos.filter(v => (getEffectiveVisibility(v) === 'private' || getEffectiveVisibility(v) === 'both') && !isFromUserSpecificChannel(v));
        return [...own, ...userSpecificForMe];
      }
      
      // If user can only see public area
      if (userAccessMode === 'public_only') {
        const pub = videos.filter(v => {
          if (isFromUserSpecificChannel(v)) return false;
          const visibility = getEffectiveVisibility(v);
          return visibility === 'public' || visibility === 'both';
        });
        return [...pub, ...userSpecificForMe];
      }
      
      // If user can see both (access_mode === 'both')
      if (userAccessMode === 'both') {
        if (clientViewMode === 'private') {
          const own = videos.filter(v => (getEffectiveVisibility(v) === 'private' || getEffectiveVisibility(v) === 'both') && !isFromUserSpecificChannel(v));
          return [...own, ...userSpecificForMe];
        } else {
          const pub = videos.filter(v => {
            if (isFromUserSpecificChannel(v)) return false;
            const visibility = getEffectiveVisibility(v);
            return visibility === 'public' || visibility === 'both';
          });
          return [...pub, ...userSpecificForMe];
        }
      }
    }
    
    // Default: Regular user - show only public videos
    const pub = videos.filter(v => {
      if (isFromUserSpecificChannel(v)) return false;
      const visibility = getEffectiveVisibility(v);
      return visibility === 'public' || visibility === 'both';
    });
    return [...pub, ...userSpecificForMe];
  })();

  // Determine if user can toggle between views (clients with 'both', regular users with 'both', OR admins)
  const canToggleViews = currentClient?.access_mode === 'both' || userAccessMode === 'both' || (isAdmin && !showManager);

  const filteredVideos = userFilteredVideos.filter((video) => {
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
    // Update URL with video id so page refresh keeps the video
    setSearchParams({ video: video.id });
  };

  const handleBackFromPlayer = () => {
    setSelectedVideo(null);
    setInitialVideoId(null); // Clear initial video id to prevent re-loading
    // Clear video from URL
    setSearchParams({});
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

  const handleGoHome = () => {
    // Reset all filters and close admin panel
    setSelectedCategory("all");
    setSearchQuery("");
    setSelectedChannelFilter(null);
    setSelectedSeriesFilter(null);
    setSelectedSeasonFilter(null);
    setSelectedVideo(null);
    setShowManager(false);
    setAdminSelectedClientId(null);
    navigate("/");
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

  // Show loading while checking auth
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Redirect unapproved users to pending page
  if (user && !isAdmin && isApproved === false) {
    return <PendingApproval />;
  }

  // Admin MFA verification flow
  if (user && isAdmin) {
    // If admin hasn't enrolled MFA yet, show setup screen
    if (mfaEnrolled === false) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <MfaSetup 
            onComplete={() => {
              refreshMfaStatus();
            }} 
          />
        </div>
      );
    }
    
    // If admin has MFA but hasn't verified this session
    if (mfaEnrolled === true && !mfaVerified) {
      return (
        <MfaVerify 
          onVerified={() => {
            setMfaAsVerified();
          }} 
          onCancel={() => {
            // Sign out and go back to auth
          }}
        />
      );
    }
  }

  if (selectedVideo) {
    return (
      <VideoPlayer 
        video={selectedVideo} 
        onBack={handleBackFromPlayer} 
        allVideos={filteredVideos}
        onVideoChange={async (video) => {
          await registerViewOnClick(video.id);
          setSelectedVideo(video);
          // Update URL when video changes
          setSearchParams({ video: video.id });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      <Header onSearch={handleSearch} showManager={showManager} onToggleManager={() => setShowManager(!showManager)} onGoHome={handleGoHome} />

      {/* Homepage Banner - YouTube channel-style with rounded corners. Hidden in admin manager view. */}
      {appSettings.platform_banner && !showManager && (
        <div className="w-full bg-background px-3 sm:px-4 lg:px-6 py-3">
          <div
            className="w-full overflow-hidden rounded-2xl bg-muted"
            style={{ aspectRatio: "2048 / 360" }}
          >
            <img
              src={appSettings.platform_banner}
              alt="Banner da plataforma"
              className="w-full h-full object-cover block"
              loading="eager"
            />
          </div>
        </div>
      )}

      {/* Admin View Mode Toggle - For admins outside manager panel */}
      {isAdmin && !showManager && !currentClient && (
        <div className="px-3 py-2 border-b border-border bg-muted/30">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium text-foreground">Visualização Admin</span>
            </div>
            <div className="flex gap-2 overflow-x-auto hide-scrollbar -mx-1 px-1">
              <button
                onClick={() => setClientViewMode('public')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-sm shrink-0 ${
                  clientViewMode === 'public'
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground hover:bg-accent border border-border'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                Pública
              </button>
              <button
                onClick={() => setClientViewMode('private')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-sm shrink-0 ${
                  clientViewMode === 'private'
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground hover:bg-accent border border-border'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                Privada
              </button>
              <button
                onClick={() => setClientViewMode('both')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-sm shrink-0 ${
                  clientViewMode === 'both'
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground hover:bg-accent border border-border'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Ambas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Client View Mode Toggle - Only for clients */}
      {currentClient && !isLoadingClient && (
        <div className="px-3 py-2 border-b border-border bg-muted/30">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2 text-sm flex-wrap">
              <Lock className="w-4 h-4 text-primary shrink-0" />
              <span className="font-medium text-foreground truncate">Olá, {currentClient.name}!</span>
              {currentClient.access_mode === 'private_only' && (
                <span className="text-xs text-muted-foreground">(Privada)</span>
              )}
              {currentClient.access_mode === 'public_only' && (
                <span className="text-xs text-muted-foreground">(Pública)</span>
              )}
              <UserSettingsDialog userId={user?.id || ""} userEmail={user?.email || ""} userName={currentClient.name} />
            </div>
            {canToggleViews && (
              <div className="flex gap-2 overflow-x-auto hide-scrollbar -mx-1 px-1">
                <button
                  onClick={() => setClientViewMode('private')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-sm shrink-0 ${
                    clientViewMode === 'private'
                      ? 'bg-primary text-primary-foreground shadow-md'
                      : 'bg-secondary text-foreground hover:bg-accent border border-border'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Privada
                </button>
                <button
                  onClick={() => setClientViewMode('public')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-sm shrink-0 ${
                    clientViewMode === 'public'
                      ? 'bg-primary text-primary-foreground shadow-md'
                      : 'bg-secondary text-foreground hover:bg-accent border border-border'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  Pública
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Regular user access bar moved into auth bar below to avoid duplication */}
      
      {/* Auth bar - show for regular users (non-admin, non-client) */}
      {user && !isAdmin && !currentClient && !isLoadingUserAccess && (
        <div className="px-4 py-2 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-primary-foreground">
                {getUserDisplayName().charAt(0).toUpperCase()}
              </span>
            </div>
            <span className="font-medium text-foreground">{getUserDisplayName()}</span>
            <span className="text-xs">(Seu Canal)</span>
            {userAccessMode === 'private_only' && (
              <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                <Lock className="w-3 h-3" />
                Área Privada
              </span>
            )}
            {userAccessMode === 'public_only' && (
              <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <Globe className="w-3 h-3" />
                Área Pública
              </span>
            )}
            {userAccessMode === 'both' && (
              <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                <Layers className="w-3 h-3" />
                {clientViewMode === 'private' ? 'Ambas (vendo Privada)' : clientViewMode === 'public' ? 'Ambas (vendo Pública)' : 'Área Pública e Área Privada'}
              </span>
            )}
          </div>
          {userAccessMode === 'both' && (
            <div className="flex gap-2 overflow-x-auto hide-scrollbar -mx-1 px-1 w-full sm:w-auto">
              <button
                onClick={() => setClientViewMode('private')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-sm shrink-0 ${
                  clientViewMode === 'private'
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground hover:bg-accent border border-border'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                Privada
              </button>
              <button
                onClick={() => setClientViewMode('public')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-sm shrink-0 ${
                  clientViewMode === 'public'
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground hover:bg-accent border border-border'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                Pública
              </button>
            </div>
          )}
        </div>
      )}

      {/* Subscribed Channels Navigation - Top 5 most watched */}
      {user && topSubscribedChannels.length > 0 && !selectedChannelFilter && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <Tv className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Suas Inscrições</span>
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar">
            {topSubscribedChannels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => navigate(`/channel/${channel.id}`)}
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
          currentViewMode={clientViewMode}
          isAdmin={isAdmin}
        />
      )}
      
      <main className="px-4 py-4">
        {isAdmin && showManager && (
          <>
            
            <div className="bg-card rounded-lg border border-border p-4 mb-4">
              <Tabs value={adminVideoViewMode} onValueChange={(v) => setAdminVideoViewMode(v as 'public' | 'private' | 'both' | 'banner')}>
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mb-4">
                  <TabsTrigger value="public" className="flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    Área Pública ({adminPublicVideos.length})
                  </TabsTrigger>
                  <TabsTrigger value="private" className="flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    Área Privada ({adminPrivateVideos.length})
                  </TabsTrigger>
                  <TabsTrigger value="both" className="flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    Ambas ({adminBothVideos.length})
                  </TabsTrigger>
                  <TabsTrigger value="banner" className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    Banner
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="public">
                  <VideoManagerAdmin
                    key="public"
                    videos={adminPublicVideos}
                    onAddVideo={addVideo}
                    onUpdateVideo={updateVideo}
                    onDeleteVideo={deleteVideo}
                    selectedClientId={null}
                    viewMode="public"
                  />
                </TabsContent>
                
                <TabsContent value="private">
                  <div className="mb-4">
                    {adminSelectedClientId ? (
                      <p className="text-sm text-muted-foreground">
                        Mostrando vídeos do cliente selecionado. Selecione outro cliente acima ou limpe a seleção para ver todos os vídeos privados.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Mostrando todos os vídeos da área privada. Selecione um cliente acima para filtrar.
                      </p>
                    )}
                  </div>
                  <VideoManagerAdmin
                    key="private"
                    videos={adminPrivateVideos}
                    onAddVideo={addVideo}
                    onUpdateVideo={updateVideo}
                    onDeleteVideo={deleteVideo}
                    selectedClientId={adminSelectedClientId}
                    viewMode="private"
                  />
                </TabsContent>
                
                <TabsContent value="both">
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground">
                      Vídeos visíveis em ambas as áreas (pública e privada).
                    </p>
                  </div>
                  <VideoManagerAdmin
                    key="both"
                    videos={adminBothVideos}
                    onAddVideo={addVideo}
                    onUpdateVideo={updateVideo}
                    onDeleteVideo={deleteVideo}
                    selectedClientId={null}
                    viewMode="both"
                  />
                </TabsContent>

                <TabsContent value="banner">
                  <BannerSettings />
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}

        {searchQuery && (
          <p className="text-sm text-muted-foreground mb-4">
            Resultados para "{searchQuery}"
          </p>
        )}

        {/* Só mostra o grid de vídeos quando NÃO estiver no modo gerenciador admin */}
        {!(isAdmin && showManager) && (
          <>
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
          </>
        )}
      </main>

    </div>
  );
};

export default Index;