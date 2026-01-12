import { useEffect, useState } from "react";
import { X, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNotificationSettings } from "@/hooks/useNotificationSettings";
import { useAuth } from "@/hooks/useAuth";

interface NotificationData {
  id: string;
  title: string;
  channelName: string;
  thumbnail: string;
}

const VideoNotification = () => {
  const { user } = useAuth();
  const { notificationsEnabled } = useNotificationSettings();
  const [notification, setNotification] = useState<NotificationData | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Subscribe to new videos
    const channel = supabase
      .channel('new-videos')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'videos'
        },
        (payload) => {
          if (!notificationsEnabled) return;
          
          const newVideo = payload.new as any;
          setNotification({
            id: newVideo.id,
            title: newVideo.title,
            channelName: newVideo.channel_name || "R6Tube Player",
            thumbnail: newVideo.thumbnail
          });
          setIsVisible(true);

          // Auto-hide after 5 seconds
          setTimeout(() => {
            setIsVisible(false);
            setTimeout(() => setNotification(null), 300);
          }, 5000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, notificationsEnabled]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => setNotification(null), 300);
  };

  if (!notification) return null;

  return (
    <div
      className={`fixed top-4 right-4 z-[100] max-w-sm w-full transition-all duration-300 ease-in-out ${
        isVisible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
      }`}
    >
      <div className="bg-card border border-border rounded-lg shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-primary/10 border-b border-border">
          <div className="flex items-center gap-2">
            <Play className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Novo Vídeo!</span>
          </div>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-accent rounded-full transition-colors"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex gap-3">
          {/* Thumbnail */}
          <div className="w-20 h-14 rounded-md overflow-hidden flex-shrink-0 bg-muted">
            <img
              src={notification.thumbnail}
              alt={notification.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground mb-1">
              {notification.channelName} publicou:
            </p>
            <p className="text-sm font-medium text-foreground line-clamp-2">
              {notification.title}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoNotification;
