import { memo, useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { Video } from "@/types/video";
import { ArrowLeft, ThumbsUp, ThumbsDown, Share2, MoreHorizontal, Bell, BellOff, Maximize, Minimize, Gauge } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useVideoInteractions } from "@/hooks/useVideoInteractions";
import { useChannelSubscription } from "@/hooks/useChannelSubscription";
import { useAuth } from "@/hooks/useAuth";
import { useWatchTimeTracker } from "@/hooks/useWatchTimeTracker";
import VideoComments from "./VideoComments";
import RecommendedVideos from "./RecommendedVideos";
import Header from "./Header";
import { toast } from "@/hooks/use-toast";

interface VideoPlayerProps {
  video: Video;
  onBack: () => void;
  allVideos?: Video[];
  onVideoChange?: (video: Video) => void;
}

const formatViewCount = (count: number): string => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M visualizações`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K visualizações`;
  }
  return `${count} visualizações`;
};

const formatCount = (count: number): string => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return count.toString();
};

const formatSubscriberCount = (count: number): string => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M inscritos`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K inscritos`;
  }
  return `${count} inscritos`;
};

const getGoogleDriveFileId = (url: string): string | null => {
  const fileId = url.match(/\/file\/d\/([^/]+)/)?.[1] || url.match(/[?&]id=([^&]+)/)?.[1];
  return fileId || null;
};

const getGoogleDrivePreviewUrl = (url: string): string => {
  const fileId = getGoogleDriveFileId(url);
  return fileId ? `https://drive.google.com/file/d/${fileId}/preview` : url;
};

const getGoogleDriveDirectUrl = (url: string): string => {
  const fileId = getGoogleDriveFileId(url);
  return fileId ? `https://drive.google.com/uc?export=download&id=${fileId}` : url;
};

// Extrai o ID de um vídeo do YouTube (suporta youtube.com/watch, youtu.be, embed e shorts)
const getYouTubeVideoId = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
    /(?:youtube\.com\/v\/)([\w-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m?.[1]) return m[1];
  }
  return null;
};

const isYouTubeUrl = (url: string): boolean =>
  /(?:youtube\.com|youtu\.be)/i.test(url) && getYouTubeVideoId(url) !== null;

const getYouTubeEmbedUrl = (url: string): string => {
  const id = getYouTubeVideoId(url);
  // rel=0 evita vídeos de outros canais; modestbranding reduz marca; playsinline para iOS
  return id
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
    : url;
};

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<void> | null = null;

const loadYouTubeIframeApi = () => {
  if (window.YT?.Player) return Promise.resolve();
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.body.appendChild(script);
    }
  });

  return youtubeApiPromise;
};

interface YouTubeEmbedPlayerProps {
  videoId: string;
  title: string;
  onReady: () => void;
  onPlay: () => void;
  onPause: () => void;
}

const YouTubeEmbedPlayer = memo(({ videoId, title, onReady, onPlay, onPause }: YouTubeEmbedPlayerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const elementIdRef = useRef(`youtube-player-${videoId}-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      containerRef.current.innerHTML = "";
      const playerElement = document.createElement("div");
      playerElement.id = elementIdRef.current;
      containerRef.current.appendChild(playerElement);

      playerRef.current = new window.YT.Player(playerElement.id, {
        videoId,
        width: "100%",
        height: "100%",
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 1,
          controls: 1,
          enablejsapi: 1,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: any) => {
            if (cancelled) return;
            onReady();
            event.target?.playVideo?.();
          },
          onStateChange: (event: any) => {
            if (cancelled || !window.YT?.PlayerState) return;

            if (event.data === window.YT.PlayerState.PLAYING) {
              onReady();
              onPlay();
            }

            if (event.data === window.YT.PlayerState.PAUSED || event.data === window.YT.PlayerState.ENDED) {
              onPause();
            }
          },
          onError: (event: any) => {
            console.error("YouTube Player Error:", event.data);
            onReady();
          },
        },
      });
    });

    return () => {
      cancelled = true;
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
  }, [videoId, onReady, onPlay, onPause]);

  return <div ref={containerRef} title={title} className="absolute inset-0 h-full w-full" />;
});

YouTubeEmbedPlayer.displayName = "YouTubeEmbedPlayer";

// Converte duração "MM:SS" ou "HH:MM:SS" para segundos
const parseDurationToSeconds = (duration: string): number => {
  if (!duration) return 0;
  const parts = duration.split(":").map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
};

const VideoPlayer = ({ video, onBack, allVideos = [], onVideoChange }: VideoPlayerProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { stats, userReaction, handleReaction } = useVideoInteractions(video.id);
  const { isSubscribed, subscriberCount, toggleSubscription, isLoading: isSubLoading } = useChannelSubscription(
    video.channelId,
    user?.id
  );
  
  // Tracker de tempo de visualização (inicia automaticamente para iframes)
  const videoDurationSeconds = parseDurationToSeconds(video.duration);
  const { startTracking, stopTracking } = useWatchTimeTracker({
    videoId: video.id,
    fileSize: video.fileSize,
    videoDuration: videoDurationSeconds,
  });
  
  const [showOverlay, setShowOverlay] = useState(true);
  const [isCustomFullscreen, setIsCustomFullscreen] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isBuffering, setIsBuffering] = useState(true);
  const [bufferProgress, setBufferProgress] = useState(0);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [driveDirectFailed, setDriveDirectFailed] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const playbackSpeeds = [0.5, 0.75, 1, 1.15, 1.25, 1.5, 1.65, 2];
  const isDriveVideo = video.videoUrl.includes("drive.google.com");
  const isYouTubeVideo = isYouTubeUrl(video.videoUrl);
  const youTubeVideoId = isYouTubeVideo ? getYouTubeVideoId(video.videoUrl) : null;
  const shouldUseNativeDrivePlayer = isDriveVideo && Capacitor.isNativePlatform() && !driveDirectFailed;

  const hideLoadingOverlay = useCallback(() => {
    const overlay = videoContainerRef.current?.querySelector('.video-loading-overlay');
    overlay?.classList.add('hidden');
  }, []);

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  // Função para resetar o timer do overlay - usa 5 segundos para garantir que oculte DEPOIS da barra do MEGA
  const resetOverlayTimer = () => {
    setShowOverlay(true);
    if (overlayTimeoutRef.current) {
      clearTimeout(overlayTimeoutRef.current);
    }
    overlayTimeoutRef.current = setTimeout(() => {
      setShowOverlay(false);
    }, 6000); // Oculta após 6 segundos para sincronizar com a barra do MEGA
  };

  useEffect(() => {
    setDriveDirectFailed(false);
    setIframeReady(false);
  }, [video.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCustomFullscreen) {
        setIsCustomFullscreen(false);
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsCustomFullscreen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      if (overlayTimeoutRef.current) {
        clearTimeout(overlayTimeoutRef.current);
      }
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isCustomFullscreen]);

  // Toggle fullscreen customizado
  const toggleCustomFullscreen = useCallback(async () => {
    if (!videoContainerRef.current) return;

    if (!isCustomFullscreen) {
      try {
        await videoContainerRef.current.requestFullscreen();
        setIsCustomFullscreen(true);
      } catch (err) {
        console.error('Erro ao entrar em fullscreen:', err);
      }
    } else {
      try {
        await document.exitFullscreen();
        setIsCustomFullscreen(false);
      } catch (err) {
        console.error('Erro ao sair de fullscreen:', err);
      }
    }
  }, [isCustomFullscreen]);

  const handleChannelClick = () => {
    if (video.channelId) {
      onBack();
      navigate(`/channel/${video.channelId}`);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: video.title,
      text: `Assista: ${video.title}`,
      url: shareUrl,
    };

    try {
      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          title: "Link copiado!",
          description: "O link do vídeo foi copiado para a área de transferência.",
        });
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          title: "Link copiado!",
          description: "O link do vídeo foi copiado para a área de transferência.",
        });
      }
    }
  };

  const handleSubscribeClick = () => {
    if (!video.channelId) {
      toast({
        title: "Canal não disponível",
        description: "Este vídeo não está associado a um canal.",
        variant: "destructive",
      });
      return;
    }
    toggleSubscription();
  };

  const handleRecommendedVideoClick = (recommendedVideo: Video) => {
    if (onVideoChange) {
      onVideoChange(recommendedVideo);
    }
  };

  return (
    <div className="min-h-screen bg-background animate-fade-in">
      {/* Header with Sidebar */}
      <Header hideSearch onGoHome={onBack} />

      {/* Back Button - Below Header */}
      <div className="px-4 pt-2">
        <button 
          onClick={onBack}
          className="p-2 bg-background/80 backdrop-blur rounded-full hover:bg-accent transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
      </div>

      {/* Main Layout - Video + Sidebar */}
      <div className="flex flex-col lg:flex-row gap-6 p-4 max-w-[1800px] mx-auto">
        {/* Left Side - Main Video */}
        <div className="flex-1 min-w-0">
          {/* Video Player */}
          <div className="relative bg-background rounded-xl overflow-hidden">
            <div 
              ref={videoContainerRef}
              className={`bg-secondary relative overflow-hidden ${isCustomFullscreen ? 'w-screen h-screen' : 'aspect-video rounded-xl'}`}
            >
              {/* Loading spinner */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10 pointer-events-none video-loading-overlay">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
              
              {isYouTubeVideo ? (
                <iframe
                  src={getYouTubeEmbedUrl(video.videoUrl)}
                  title={video.title}
                  className="absolute inset-0 w-full h-full"
                  style={{ border: 'none' }}
                  allow="autoplay; fullscreen; encrypted-media; accelerometer; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="eager"
                  referrerPolicy="strict-origin-when-cross-origin"
                  onLoad={(e) => {
                    const overlay = e.currentTarget.closest('.bg-secondary')?.querySelector('.video-loading-overlay');
                    if (overlay) overlay.classList.add('hidden');
                  }}
                />
              ) : shouldUseNativeDrivePlayer ? (
                <video
                  ref={videoRef}
                  src={getGoogleDriveDirectUrl(video.videoUrl)}
                  poster={video.thumbnail}
                  controls
                  preload="metadata"
                  playsInline
                  webkit-playsinline="true"
                  className="absolute inset-0 w-full h-full object-contain bg-background"
                  onLoadedData={(e) => {
                    const overlay = e.currentTarget.closest('.bg-secondary')?.querySelector('.video-loading-overlay');
                    if (overlay) overlay.classList.add('hidden');
                    if (videoRef.current) {
                      videoRef.current.playbackRate = playbackSpeed;
                    }
                  }}
                  onPlaying={startTracking}
                  onPause={stopTracking}
                  onEnded={stopTracking}
                  onError={() => {
                    setDriveDirectFailed(true);
                    const overlay = videoContainerRef.current?.querySelector('.video-loading-overlay');
                    if (overlay) overlay.classList.add('hidden');
                  }}
                />
              ) : isDriveVideo ? (
                <div className="relative w-full h-full overflow-hidden bg-background">
                  <iframe
                    src={getGoogleDrivePreviewUrl(video.videoUrl)}
                    title={video.title}
                    className="absolute inset-0 w-full h-full"
                    style={{
                      border: 'none',
                    }}
                    allow="autoplay; fullscreen; encrypted-media; accelerometer; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="eager"
                    referrerPolicy="no-referrer-when-downgrade"
                    onLoad={(e) => {
                      const overlay = e.currentTarget.closest('.bg-secondary')?.querySelector('.video-loading-overlay');
                      if (overlay) overlay.classList.add('hidden');
                      // Aguarda o player do Drive buferizar antes de revelar
                      setTimeout(() => setIframeReady(true), 2500);
                    }}
                  />
                  {/* Pré-carregamento: cobre o iframe com a thumbnail enquanto o Drive buferiza */}
                  {!iframeReady && (
                    <div className="absolute inset-0 z-30 bg-black flex items-center justify-center">
                      {video.thumbnail && (
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="absolute inset-0 w-full h-full object-contain opacity-60"
                        />
                      )}
                      <div className="relative flex flex-col items-center gap-3">
                        <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-white text-sm font-medium drop-shadow-lg">Pré-carregando vídeo...</p>
                      </div>
                    </div>
                  )}
                  {/* Tarja transparente cobrindo o botão "abrir em nova aba" do Google Drive (visível em modo normal e fullscreen) */}
                  <div
                    className="absolute top-0 right-0 z-40"
                    style={{
                      width: '70px',
                      height: '70px',
                      background: 'transparent',
                      pointerEvents: 'all',
                    }}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); return false; }}
                    onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); return false; }}
                    onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  />
                </div>

              ) : video.videoUrl.includes("mega.nz/embed") ? (
                <div className="relative w-full h-full">
                  <iframe
                    src={video.videoUrl}
                    className="w-full h-full"
                    allow="autoplay; encrypted-media; accelerometer; gyroscope"
                    loading="eager"
                    referrerPolicy="no-referrer-when-downgrade"
                    style={{ border: 'none' }}
                    onLoad={(e) => {
                      const overlay = e.currentTarget.closest('.bg-secondary')?.querySelector('.video-loading-overlay');
                      if (overlay) overlay.classList.add('hidden');
                      // Aguarda o player do MEGA buferizar antes de revelar
                      setTimeout(() => setIframeReady(true), 2500);
                    }}
                  />
                  {/* Pré-carregamento: cobre o iframe com a thumbnail enquanto o MEGA buferiza */}
                  {!iframeReady && (
                    <div className="absolute inset-0 z-20 bg-black flex items-center justify-center">
                      {video.thumbnail && (
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="absolute inset-0 w-full h-full object-contain opacity-60"
                        />
                      )}
                      <div className="relative flex flex-col items-center gap-3">
                        <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-white text-sm font-medium drop-shadow-lg">Pré-carregando vídeo...</p>
                      </div>
                    </div>
                  )}
                  {/* Overlay transparente para bloquear cliques na barra superior do MEGA */}
                  <div 
                    className="absolute top-0 left-0 right-0 h-12 z-30"
                    style={{ 
                      pointerEvents: 'all',
                      background: 'transparent',
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      return false;
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      return false;
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  />
                  {/* Botão de fullscreen customizado - posicionado sobre o botão original do MEGA */}
                  <button
                    onClick={toggleCustomFullscreen}
                    className="absolute bottom-[8px] right-[18px] z-40 w-[40px] h-[40px] flex items-center justify-center bg-black/50 hover:bg-black/70 rounded transition-colors cursor-pointer"
                    title={isCustomFullscreen ? "Sair da tela cheia" : "Tela cheia"}
                  >
                    {isCustomFullscreen ? (
                      <Minimize className="w-6 h-6 text-white" />
                    ) : (
                      <Maximize className="w-6 h-6 text-white" />
                    )}
                  </button>
                </div>
              ) : video.videoUrl.includes("playbook.com") ? (
                <>
                  <iframe
                    src={video.videoUrl}
                    className="w-full h-full"
                    allow="autoplay; encrypted-media; fullscreen; accelerometer; gyroscope"
                    allowFullScreen
                    loading="eager"
                    referrerPolicy="no-referrer-when-downgrade"
                    style={{ border: 'none' }}
                    onLoad={(e) => {
                      const overlay = e.currentTarget.parentElement?.querySelector('.video-loading-overlay');
                      if (overlay) overlay.classList.add('hidden');
                    }}
                  />
                  {/* Overlay transparente para bloquear cliques na barra superior do Playbook */}
                  <div 
                    className="absolute top-0 left-0 right-0 h-12 z-20"
                    style={{ 
                      pointerEvents: 'all',
                      background: 'transparent',
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      return false;
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      return false;
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  />
                </>
              ) : (
                <div className="relative w-full h-full">
                  {/* Buffering overlay with progress */}
                  {isBuffering && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
                      <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
                      <p className="text-white text-sm mb-2">Carregando vídeo...</p>
                      <div className="w-48 h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${bufferProgress}%` }}
                        />
                      </div>
                      <p className="text-white text-xs mt-2">{Math.round(bufferProgress)}%</p>
                    </div>
                  )}
                  <video
                    ref={videoRef}
                    src={video.videoUrl}
                    poster={video.thumbnail}
                    controls
                    preload="auto"
                    className="w-full h-full object-contain mb-1"
                    playsInline
                    webkit-playsinline="true"
                    crossOrigin="anonymous"
                    onProgress={(e) => {
                      const video = e.currentTarget;
                      if (video.buffered.length > 0 && video.duration > 0) {
                        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
                        const progress = (bufferedEnd / video.duration) * 100;
                        setBufferProgress(Math.min(progress, 100));
                        
                        // Começa a reproduzir quando tiver pelo menos 15% bufferizado ou 10 segundos
                        const minBufferSeconds = Math.min(10, video.duration * 0.15);
                        if (bufferedEnd >= minBufferSeconds && !isVideoReady) {
                          setIsVideoReady(true);
                          setIsBuffering(false);
                          video.play().catch(console.error);
                        }
                      }
                    }}
                    onCanPlayThrough={() => {
                      const overlay = videoRef.current?.closest('.bg-secondary')?.querySelector('.video-loading-overlay');
                      if (overlay) overlay.classList.add('hidden');
                      setIsBuffering(false);
                      setIsVideoReady(true);
                      if (videoRef.current) {
                        videoRef.current.playbackRate = playbackSpeed;
                        videoRef.current.play().catch(console.error);
                      }
                    }}
                    onWaiting={() => {
                      // Vídeo pausou para buffering durante reprodução
                      if (isVideoReady) {
                        setIsBuffering(true);
                      }
                    }}
                    onPlaying={() => {
                      setIsBuffering(false);
                      startTracking();
                    }}
                    onPause={() => {
                      stopTracking();
                    }}
                    onEnded={() => {
                      stopTracking();
                    }}
                    onLoadedData={(e) => {
                      const overlay = e.currentTarget.closest('.bg-secondary')?.querySelector('.video-loading-overlay');
                      if (overlay) overlay.classList.add('hidden');
                      if (videoRef.current) {
                        videoRef.current.playbackRate = playbackSpeed;
                      }
                    }}
                  />
                  {/* Speed control button */}
                  <div className="absolute bottom-16 right-4 z-40">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="flex items-center gap-1 px-3 py-2 bg-black/70 hover:bg-black/90 text-white rounded-lg text-sm font-medium transition-colors"
                          title="Velocidade de reprodução"
                        >
                          <Gauge className="w-4 h-4" />
                          <span>{playbackSpeed}x</span>
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-popover border-border">
                        {playbackSpeeds.map((speed) => (
                          <DropdownMenuItem
                            key={speed}
                            onClick={() => handleSpeedChange(speed)}
                            className={`cursor-pointer ${playbackSpeed === speed ? 'bg-primary text-primary-foreground' : ''}`}
                          >
                            {speed}x {speed === 1 && '(Normal)'}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Video Info */}
          <div className="mt-4 space-y-4">
            <h1 className="text-xl font-semibold text-foreground leading-snug">
              {video.title}
            </h1>
            
            <p className="text-sm text-muted-foreground">
              {formatViewCount(stats.viewCount)} • {video.uploadedAt}
            </p>

            {/* Actions */}
            <div className="flex gap-2 overflow-x-auto hide-scrollbar py-2">
              <button 
                onClick={() => handleReaction('like')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                  userReaction.type === 'like' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-secondary hover:bg-accent'
                }`}
              >
                <ThumbsUp className={`w-5 h-5 ${userReaction.type === 'like' ? 'fill-current' : ''}`} />
                <span className="text-sm font-medium">{formatCount(stats.likeCount)}</span>
              </button>
              <button 
                onClick={() => handleReaction('dislike')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                  userReaction.type === 'dislike' 
                    ? 'bg-destructive text-destructive-foreground' 
                    : 'bg-secondary hover:bg-accent'
                }`}
              >
                <ThumbsDown className={`w-5 h-5 ${userReaction.type === 'dislike' ? 'fill-current' : ''}`} />
                <span className="text-sm font-medium">{formatCount(stats.dislikeCount)}</span>
              </button>
              <button 
                onClick={handleShare}
                className="flex items-center gap-2 bg-secondary hover:bg-accent px-4 py-2 rounded-full transition-colors"
              >
                <Share2 className="w-5 h-5" />
                <span className="text-sm font-medium">Compartilhar</span>
              </button>
              <button className="flex items-center gap-2 bg-secondary hover:bg-accent px-4 py-2 rounded-full transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>

            {/* Channel Info */}
            <div className="flex items-center justify-between py-3 border-t border-b border-border">
              <div 
                className={`flex items-center gap-3 ${video.channelId ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
                onClick={handleChannelClick}
              >
                <img
                  src={video.channelAvatar}
                  alt={video.channelName}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <p className="text-sm font-medium text-foreground">{video.channelName}</p>
                  <p className="text-xs text-muted-foreground">{formatSubscriberCount(subscriberCount)}</p>
                </div>
              </div>
              <button 
                onClick={handleSubscribeClick}
                disabled={isSubLoading || !video.channelId}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors disabled:opacity-50 ${
                  isSubscribed
                    ? 'bg-secondary text-foreground hover:bg-accent'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                }`}
              >
                {isSubscribed ? (
                  <>
                    <BellOff className="w-4 h-4" />
                    Inscrito
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4" />
                    Inscrever-se
                  </>
                )}
              </button>
            </div>

            {/* Description */}
            <div className="bg-secondary rounded-xl p-3 space-y-2">
              {/* Series/Season/Episode Info */}
              {(video.seriesName || video.seasonName || video.episodeNumber) && (
                <div className="flex flex-wrap gap-2 text-xs">
                  {video.seriesName && (
                    <span className="bg-primary/10 text-primary px-2 py-1 rounded-full">
                      📺 {video.seriesName}
                    </span>
                  )}
                  {video.seasonName && (
                    <span className="bg-accent/50 text-foreground px-2 py-1 rounded-full">
                      {video.seasonName}
                    </span>
                  )}
                  {video.episodeNumber && (
                    <span className="bg-muted text-muted-foreground px-2 py-1 rounded-full">
                      Capítulo {video.episodeNumber}
                    </span>
                  )}
                </div>
              )}
              
              {/* Custom Description */}
              <p className="text-sm text-foreground">
                {video.description || `Assista ${video.title}. Não se esqueça de curtir e se inscrever no canal para mais conteúdo!`}
              </p>
            </div>

            {/* Comments */}
            <VideoComments videoId={video.id} />
          </div>
        </div>

        {/* Right Side - Recommended Videos (Hidden on Mobile, Visible on Desktop) */}
        <div className="hidden lg:block w-[400px] flex-shrink-0">
          <div className="sticky top-4">
            <RecommendedVideos 
              videos={allVideos} 
              currentVideoId={video.id}
              onVideoClick={handleRecommendedVideoClick}
            />
          </div>
        </div>
      </div>

      {/* Mobile Recommended Videos */}
      <div className="lg:hidden p-4 border-t border-border">
        <RecommendedVideos 
          videos={allVideos} 
          currentVideoId={video.id}
          onVideoClick={handleRecommendedVideoClick}
        />
      </div>
    </div>
  );
};

export default VideoPlayer;