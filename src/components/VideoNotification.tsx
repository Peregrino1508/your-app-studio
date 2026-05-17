import { useEffect, useState } from "react";
import { X, Play, Globe, Lock, Layers } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNotificationSettings } from "@/hooks/useNotificationSettings";
import { useAuth } from "@/hooks/useAuth";

interface NotificationData {
  id: string;
  title: string;
  channelName: string;
  thumbnail: string;
  visibility: 'public' | 'private' | 'both';
}

const VideoNotification = () => {
  const { user } = useAuth();
  const { notificationsEnabled } = useNotificationSettings();
  const [notification, setNotification] = useState<NotificationData | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const getVisibilityInfo = (visibility: string) => {
    switch (visibility) {
      case 'private':
        return { label: 'Área Privada', icon: Lock, color: 'text-amber-500' };
      case 'both':
        return { label: 'Ambas as Áreas', icon: Layers, color: 'text-purple-500' };
      default:
        return { label: 'Área Pública', icon: Globe, color: 'text-green-500' };
    }
  };

  const showNotification = (data: NotificationData) => {
    setNotification(data);
    setIsVisible(true);

    // Auto-hide after 5 seconds
    setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => setNotification(null), 300);
    }, 5000);
  };

  useEffect(() => {
    if (!user) return;

    let ownerId: string | null = null;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      const { data: ownerData } = await supabase.rpc('get_user_owner', { _user_id: user.id });
      ownerId = (ownerData as string) || null;

      channel = supabase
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
            // Only notify if the new video belongs to this user's owner (admin/subadmin lineage)
            if (!ownerId || newVideo.created_by !== ownerId) return;

            showNotification({
              id: newVideo.id,
              title: newVideo.title,
              channelName: newVideo.channel_name || "R6Tube Player",
              thumbnail: newVideo.thumbnail,
              visibility: newVideo.visibility || 'public'
            });
          }
        )
        .subscribe();
    })();

    // Listen for test notifications
    const handleTestNotification = (event: CustomEvent) => {
      const video = event.detail;
      showNotification({
        id: video.id,
        title: video.title,
        channelName: video.channel_name || "R6Tube Player",
        thumbnail: video.thumbnail,
        visibility: video.visibility || 'public'
      });
    };

    window.addEventListener('test-notification', handleTestNotification as EventListener);

    return () => {
      if (channel) supabase.removeChannel(channel);
      window.removeEventListener('test-notification', handleTestNotification as EventListener);
    };
  }, [user, notificationsEnabled]);


  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => setNotification(null), 300);
  };

  if (!notification) return null;

  const visibilityInfo = getVisibilityInfo(notification.visibility);
  const VisibilityIcon = visibilityInfo.icon;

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

        {/* Visibility Badge */}
        <div className="px-4 pb-3">
          <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-secondary ${visibilityInfo.color}`}>
            <VisibilityIcon className="w-3 h-3" />
            {visibilityInfo.label}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoNotification;
