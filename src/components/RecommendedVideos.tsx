import { Video } from "@/types/video";
import { supabase } from "@/integrations/supabase/client";

interface RecommendedVideosProps {
  videos: Video[];
  currentVideoId: string;
  onVideoClick: (video: Video) => void;
}

const formatViewCount = (count: number): string => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M visualizações`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(0)}K visualizações`;
  }
  return `${count} visualizações`;
};

const formatTimeAgo = (date: string): string => {
  if (!date) return "";
  const now = new Date();
  const uploadDate = new Date(date);
  const diffInMs = now.getTime() - uploadDate.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
  
  if (diffInDays === 0) return "hoje";
  if (diffInDays === 1) return "há 1 dia";
  if (diffInDays < 7) return `há ${diffInDays} dias`;
  if (diffInDays < 30) return `há ${Math.floor(diffInDays / 7)} semanas`;
  if (diffInDays < 365) return `há ${Math.floor(diffInDays / 30)} meses`;
  return `há ${Math.floor(diffInDays / 365)} anos`;
};

// Helper to parse view count from string like "1.2K visualizações"
const parseViewCount = (views: string): number => {
  if (!views) return 0;
  const num = parseFloat(views.replace(/[^\d.,]/g, '').replace(',', '.'));
  if (views.includes('M')) return num * 1000000;
  if (views.includes('K')) return num * 1000;
  return num || 0;
};

const RecommendedVideos = ({ videos, currentVideoId, onVideoClick }: RecommendedVideosProps) => {
  // Filter out current video and sort by view count (most watched first)
  const recommendedVideos = videos
    .filter(v => v.id !== currentVideoId)
    .sort((a, b) => parseViewCount(b.views) - parseViewCount(a.views))
    .slice(0, 20);

  if (recommendedVideos.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground px-1">Mais assistidos</h3>
      <div className="space-y-2">
        {recommendedVideos.map((video) => (
          <div
            key={video.id}
            onClick={() => onVideoClick(video)}
            className="flex gap-2 cursor-pointer hover:bg-secondary/50 rounded-lg p-1 transition-colors group"
          >
            {/* Thumbnail */}
            <div className="relative flex-shrink-0 w-40 h-[90px] rounded-lg overflow-hidden bg-secondary">
              <img
                src={video.thumbnail}
                alt={video.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
              {video.duration && (
                <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                  {video.duration}
                </span>
              )}
            </div>
            
            {/* Info */}
            <div className="flex-1 min-w-0 py-0.5">
              <h4 className="text-sm font-medium text-foreground line-clamp-2 leading-snug mb-1">
                {video.title}
              </h4>
              <p className="text-xs text-muted-foreground line-clamp-1">
                {video.channelName}
              </p>
              <p className="text-xs text-muted-foreground">
                {video.views} • {formatTimeAgo(video.uploadedAt || "")}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecommendedVideos;
