import { useNavigate } from "react-router-dom";
import { Video } from "@/types/video";
import { MoreVertical } from "lucide-react";

interface VideoCardProps {
  video: Video;
  onClick: (video: Video) => void;
}

const VideoCard = ({ video, onClick }: VideoCardProps) => {
  const navigate = useNavigate();

  const handleChannelClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (video.channelId) {
      navigate(`/channel/${video.channelId}`);
    }
  };

  return (
    <article 
      className="video-card animate-fade-in"
      onClick={() => onClick(video)}
    >
      {/* Thumbnail */}
      <div
        className="relative aspect-video rounded-xl overflow-hidden bg-secondary mb-3"
        style={{
          border: '1px solid transparent',
          backgroundImage: 'linear-gradient(hsl(var(--secondary)), hsl(var(--secondary))), linear-gradient(135deg, #b026ff, #ffffff, #b026ff)',
          backgroundOrigin: 'border-box',
          backgroundClip: 'padding-box, border-box',
          boxShadow: '0 0 6px rgba(176, 38, 255, 0.7), 0 0 12px rgba(255, 255, 255, 0.4)',
        }}
      >
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute bottom-2 right-2 bg-background/90 px-1.5 py-0.5 rounded text-xs font-medium text-foreground">
          {video.duration}
        </div>
      </div>

      {/* Info */}
      <div className="flex gap-3">
        <img
          src={video.channelAvatar}
          alt={video.channelName}
          className={`w-9 h-9 rounded-full object-cover flex-shrink-0 ${video.channelId ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
          onClick={handleChannelClick}
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-foreground line-clamp-2 leading-snug mb-1">
            {video.title}
          </h3>
          <p 
            className={`text-xs text-muted-foreground ${video.channelId ? 'cursor-pointer hover:text-foreground transition-colors' : ''}`}
            onClick={handleChannelClick}
          >
            {video.channelName}
          </p>
          <p className="text-xs text-muted-foreground">
            {video.views} • {video.uploadedAt}
            {video.visibility && (
              <span className={`ml-1 ${
                video.visibility === 'public' ? 'text-green-500' : 
                video.visibility === 'private' ? 'text-blue-500' : 
                'text-purple-500'
              }`}>
                • {video.visibility === 'public' ? 'Pública' : 
                   video.visibility === 'private' ? 'Privada' : 
                   video.visibility === 'channel' ? 'Privada' :
                   'Ambas'}
              </span>
            )}
          </p>
        </div>
        <button 
          className="p-1 hover:bg-accent rounded-full transition-colors flex-shrink-0 h-fit"
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <MoreVertical className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>
    </article>
  );
};

export default VideoCard;
