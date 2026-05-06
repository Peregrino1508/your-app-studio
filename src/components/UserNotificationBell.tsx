import { useEffect, useRef, useState } from "react";
import { Bell, Check, Trash2, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNotificationSettings } from "@/hooks/useNotificationSettings";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const SOUND_KEY = "notification_sound_url";
const STORAGE_KEY = "user_video_notifications";
const LAST_SEEN_KEY = "user_video_notifications_last_seen";
const MAX_ITEMS = 50;

interface VideoNotif {
  id: string;
  videoId: string;
  title: string;
  channelName: string;
  thumbnail: string;
  createdAt: string;
  read: boolean;
}

const loadStored = (userId: string): VideoNotif[] => {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveStored = (userId: string, items: VideoNotif[]) => {
  try {
    localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {}
};

const UserNotificationBell = () => {
  const { user, isAdmin } = useAuth();
  const { notificationsEnabled } = useNotificationSettings();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<VideoNotif[]>([]);
  const [soundUrl, setSoundUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Load saved notifications + missed videos + admin sound
  useEffect(() => {
    if (!user || isAdmin) return;
    let cancelled = false;

    const init = async () => {
      const stored = loadStored(user.id);
      const lastSeen =
        localStorage.getItem(`${LAST_SEEN_KEY}_${user.id}`) ||
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const [{ data: videos }, { data: setting }] = await Promise.all([
        supabase
          .from("videos")
          .select("id,title,channel_name,thumbnail,created_at")
          .gt("created_at", lastSeen)
          .order("created_at", { ascending: false })
          .limit(MAX_ITEMS),
        supabase.from("app_settings").select("value").eq("key", SOUND_KEY).maybeSingle(),
      ]);

      if (cancelled) return;
      if (setting?.value) setSoundUrl(setting.value);

      const existingIds = new Set(stored.map((s) => s.videoId));
      const fresh: VideoNotif[] = (videos || [])
        .filter((v: any) => !existingIds.has(v.id))
        .map((v: any) => ({
          id: `${v.id}-${v.created_at}`,
          videoId: v.id,
          title: v.title,
          channelName: v.channel_name || "Novo vídeo",
          thumbnail: v.thumbnail,
          createdAt: v.created_at,
          read: false,
        }));

      const merged = [...fresh, ...stored].slice(0, MAX_ITEMS);
      setNotifications(merged);
      saveStored(user.id, merged);
    };

    init();
    return () => {
      cancelled = true;
    };
  }, [user, isAdmin]);

  // Realtime subscribe to new videos
  useEffect(() => {
    if (!user || isAdmin) return;

    const channel = supabase
      .channel("user-video-notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "videos" },
        (payload) => {
          const v = payload.new as any;
          const item: VideoNotif = {
            id: `${v.id}-${v.created_at}`,
            videoId: v.id,
            title: v.title,
            channelName: v.channel_name || "Novo vídeo",
            thumbnail: v.thumbnail,
            createdAt: v.created_at,
            read: false,
          };
          setNotifications((prev) => {
            if (prev.some((p) => p.videoId === item.videoId)) return prev;
            const next = [item, ...prev].slice(0, MAX_ITEMS);
            saveStored(user.id, next);
            return next;
          });
          if (notificationsEnabled) {
            try {
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
                audioRef.current.play().catch(() => {});
              }
            } catch {}
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isAdmin, notificationsEnabled]);

  const markAllRead = () => {
    if (!user) return;
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    saveStored(user.id, next);
    localStorage.setItem(`${LAST_SEEN_KEY}_${user.id}`, new Date().toISOString());
  };

  const markRead = (id: string) => {
    if (!user) return;
    const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    setNotifications(next);
    saveStored(user.id, next);
  };

  const removeNotification = (id: string) => {
    if (!user) return;
    const next = notifications.filter((n) => n.id !== id);
    setNotifications(next);
    saveStored(user.id, next);
  };

  const openVideo = (n: VideoNotif) => {
    markRead(n.id);
    navigate(`/?video=${n.videoId}`);
  };

  if (!user || isAdmin) return null;

  return (
    <>
      {soundUrl && <audio ref={audioRef} src={soundUrl} preload="auto" />}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="relative p-2 hover:bg-accent rounded-full transition-colors"
            title="Notificações"
            aria-label="Notificações"
          >
            <Bell className="w-5 h-5 text-foreground" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-96 p-0">
          <div className="flex items-center justify-between px-3 py-2 border-b">
            <span className="font-semibold text-sm">Notificações</span>
            <Button size="sm" variant="ghost" onClick={markAllRead} title="Marcar tudo como lido">
              <Check className="w-4 h-4" />
            </Button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Nenhuma notificação
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-3 py-2 border-b last:border-b-0 hover:bg-accent/50 ${
                    !n.read ? "bg-accent/30" : ""
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      onClick={() => openVideo(n)}
                      className="w-20 h-14 rounded overflow-hidden flex-shrink-0 bg-muted relative group"
                    >
                      {n.thumbnail ? (
                        <img src={n.thumbnail} alt={n.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Play className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                        <Play className="w-5 h-5 text-white opacity-0 group-hover:opacity-100" />
                      </div>
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                        <p className="font-medium text-sm truncate">Novo vídeo</p>
                      </div>
                      <button
                        onClick={() => openVideo(n)}
                        className="text-xs text-foreground hover:underline text-left line-clamp-2 mt-0.5"
                      >
                        {n.title}
                      </button>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {n.channelName} · {new Date(n.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      {!n.read && (
                        <button
                          onClick={() => markRead(n.id)}
                          className="p-1 hover:bg-accent rounded"
                          title="Marcar como lida"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => removeNotification(n.id)}
                        className="p-1 hover:bg-accent rounded text-destructive"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};

export default UserNotificationBell;
