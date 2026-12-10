import { useNavigate } from "react-router-dom";
import { Video } from "@/types/video";
import { videoTimeAgo } from "@/lib/timeAgo";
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
        className="neon-border relative aspect-video rounded-xl overflow-hidden bg-secondary mb-3"
        style={{
          boxShadow: '0 0 8px rgba(176, 38, 255, 0.5), 0 0 16px rgba(255, 255, 255, 0.25)',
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
            {video.views} • {videoTimeAgo(video)}
            {(() => {
              const effective = video.visibility && video.visibility !== 'channel'
                ? video.visibility
                : (video.channelVisibility || video.visibility);
              if (!effective) return null;
              const isSpecific = typeof effective === 'string' && effective.startsWith('user_specific');
              const parts: { label: string; color: string }[] = [];
              if (isSpecific) parts.push({ label: 'Específico', color: 'text-orange-500' });
              if (effective === 'public' || effective === 'user_specific_public') {
                parts.push({ label: 'Pública', color: 'text-green-500' });
              } else if (effective === 'private' || effective === 'channel' || effective === 'user_specific_private') {
                parts.push({ label: 'Privada', color: 'text-blue-500' });
              } else if (effective === 'both' || effective === 'user_specific_both') {
                parts.push({ label: 'Pública', color: 'text-green-500' });
                parts.push({ label: 'Privada', color: 'text-blue-500' });
              } else if (!isSpecific) {
                parts.push({ label: 'Ambas', color: 'text-purple-500' });
              }
              if (effective === 'user_specific') {
                // only "Específico" alone
              }
              return (
                <span className="ml-1">
                  • {parts.map((p, i) => (
                    <span key={i} className={p.color}>
                      {i > 0 ? ' e ' : ''}{p.label}
                    </span>
                  ))}
                </span>
              );
            })()}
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
