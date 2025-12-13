import { useEffect, useRef, useState } from "react";
import { Video } from "@/types/video";
import { ArrowLeft, ThumbsUp, ThumbsDown, Share2, MoreHorizontal, Bell, BellOff } from "lucide-react";
import { useVideoInteractions } from "@/hooks/useVideoInteractions";
import { useChannelSubscription } from "@/hooks/useChannelSubscription";
import { useAuth } from "@/hooks/useAuth";
import VideoComments from "./VideoComments";
import { toast } from "@/hooks/use-toast";

interface VideoPlayerProps {
  video: Video;
  onBack: () => void;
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

const VIEW_THRESHOLD_SECONDS = 30;

const VideoPlayer = ({ video, onBack }: VideoPlayerProps) => {
  const { user } = useAuth();
  const { stats, userReaction, registerView, handleReaction } = useVideoInteractions(video.id);
  const { isSubscribed, subscriberCount, toggleSubscription, isLoading: isSubLoading } = useChannelSubscription(
    video.channelId,
    user?.id
  );
  
  const [viewRegistered, setViewRegistered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const watchTimeRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // For native video: track actual watch time
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement || video.videoUrl.includes("drive.google.com")) return;

    const handleTimeUpdate = () => {
      if (!viewRegistered && videoElement.currentTime >= VIEW_THRESHOLD_SECONDS) {
        registerView();
        setViewRegistered(true);
      }
    };

    videoElement.addEventListener("timeupdate", handleTimeUpdate);
    return () => videoElement.removeEventListener("timeupdate", handleTimeUpdate);
  }, [registerView, viewRegistered, video.videoUrl]);

  // For iframe (Google Drive): use a 30-second timer since we can't access iframe video state
  useEffect(() => {
    if (!video.videoUrl.includes("drive.google.com") || viewRegistered) return;

    timerRef.current = setTimeout(() => {
      registerView();
      setViewRegistered(true);
    }, VIEW_THRESHOLD_SECONDS * 1000);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [registerView, viewRegistered, video.videoUrl]);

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

  return (
    <div className="min-h-screen bg-background animate-fade-in">
      {/* Video Player */}
      <div className="relative bg-background">
        <button 
          onClick={onBack}
          className="absolute top-4 left-4 z-10 p-2 bg-background/80 backdrop-blur rounded-full hover:bg-background transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="aspect-video bg-secondary">
          {video.videoUrl.includes("drive.google.com") ? (
            <iframe
              src={video.videoUrl}
              className="w-full h-full"
              allow="autoplay; encrypted-media"
              allowFullScreen
            />
          ) : (
            <video
              ref={videoRef}
              src={video.videoUrl}
              poster={video.thumbnail}
              controls
              autoPlay
              className="w-full h-full object-contain"
            />
          )}
        </div>
      </div>

      {/* Video Info */}
      <div className="p-4 space-y-4">
        <h1 className="text-lg font-semibold text-foreground leading-snug">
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
          <div className="flex items-center gap-3">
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
  );
};

export default VideoPlayer;