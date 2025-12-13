import { Video } from "@/types/video";
import { ArrowLeft, ThumbsUp, ThumbsDown, Share2, Download, MoreHorizontal } from "lucide-react";

interface VideoPlayerProps {
  video: Video;
  onBack: () => void;
}

const VideoPlayer = ({ video, onBack }: VideoPlayerProps) => {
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
          {video.views} • {video.uploadedAt}
        </p>

        {/* Actions */}
        <div className="flex gap-2 overflow-x-auto hide-scrollbar py-2">
          <button className="flex items-center gap-2 bg-secondary hover:bg-accent px-4 py-2 rounded-full transition-colors">
            <ThumbsUp className="w-5 h-5" />
            <span className="text-sm font-medium">12K</span>
          </button>
          <button className="flex items-center gap-2 bg-secondary hover:bg-accent px-4 py-2 rounded-full transition-colors">
            <ThumbsDown className="w-5 h-5" />
          </button>
          <button className="flex items-center gap-2 bg-secondary hover:bg-accent px-4 py-2 rounded-full transition-colors">
            <Share2 className="w-5 h-5" />
            <span className="text-sm font-medium">Compartilhar</span>
          </button>
          <button className="flex items-center gap-2 bg-secondary hover:bg-accent px-4 py-2 rounded-full transition-colors">
            <Download className="w-5 h-5" />
            <span className="text-sm font-medium">Download</span>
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
              <p className="text-xs text-muted-foreground">1.5M inscritos</p>
            </div>
          </div>
          <button className="bg-primary text-primary-foreground px-4 py-2 rounded-full text-sm font-medium hover:bg-primary/90 transition-colors">
            Inscrever-se
          </button>
        </div>

        {/* Description */}
        <div className="bg-secondary rounded-xl p-3">
          <p className="text-sm text-foreground line-clamp-3">
            Este é um vídeo incrível sobre {video.title.toLowerCase()}. 
            Não se esqueça de curtir e se inscrever no canal para mais conteúdo!
          </p>
          <button className="text-sm text-muted-foreground font-medium mt-2">
            Mostrar mais
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
