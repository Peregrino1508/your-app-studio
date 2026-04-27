import { useEffect, useRef, useState } from "react";
import { Bell, Check, Trash2, Upload, Volume2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

interface AdminNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
  payment_id: string | null;
  user_id: string | null;
}

const SOUND_KEY = "notification_sound_url";

const AdminNotificationBell = () => {
  const { isAdmin, user } = useAuth();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [soundUrl, setSoundUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const initializedRef = useRef(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Load notifications + sound url
  useEffect(() => {
    if (!isAdmin || !user) return;

    const load = async () => {
      const [{ data: notifs }, { data: setting }] = await Promise.all([
        supabase
          .from("admin_notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase.from("app_settings").select("value").eq("key", SOUND_KEY).maybeSingle(),
      ]);
      setNotifications((notifs as AdminNotification[]) || []);
      if (setting?.value) setSoundUrl(setting.value);
      initializedRef.current = true;
    };
    load();
  }, [isAdmin, user]);

  // Realtime subscribe
  useEffect(() => {
    if (!isAdmin || !user) return;

    const channel = supabase
      .channel("admin-notifications-bell")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "admin_notifications" },
        (payload) => {
          const n = payload.new as AdminNotification;
          setNotifications((prev) => [n, ...prev]);
          // Play sound
          try {
            if (audioRef.current) {
              audioRef.current.currentTime = 0;
              audioRef.current.play().catch(() => {});
            }
          } catch {}
          toast({
            title: n.title,
            description: n.message,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, user]);

  const markAllRead = async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await supabase
      .from("admin_notifications")
      .update({ read: true })
      .in("id", unreadIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = async (id: string) => {
    await supabase.from("admin_notifications").update({ read: true }).eq("id", id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const removeNotification = async (id: string) => {
    await supabase.from("admin_notifications").delete().eq("id", id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleUploadSound = async (file: File) => {
    if (!file.type.startsWith("audio/")) {
      toast({ title: "Arquivo inválido", description: "Selecione um arquivo de áudio.", variant: "destructive" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Arquivo muito grande", description: "Máximo 2 MB.", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "mp3";
      const path = `admin/notification.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("notification-sounds")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("notification-sounds").getPublicUrl(path);
      const url = `${pub.publicUrl}?t=${Date.now()}`;
      const { error: setErr } = await supabase
        .from("app_settings")
        .upsert({ key: SOUND_KEY, value: url }, { onConflict: "key" });
      if (setErr) throw setErr;
      setSoundUrl(url);
      toast({ title: "Som salvo", description: "Tocará nas próximas notificações." });
    } catch (e: any) {
      toast({ title: "Erro ao enviar som", description: e.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const testSound = () => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {
      toast({ title: "Não foi possível tocar", description: "Interaja com a página primeiro.", variant: "destructive" });
    });
  };

  if (!isAdmin) return null;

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
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={testSound} title="Testar som">
                <Volume2 className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title="Enviar som personalizado"
              >
                <Upload className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={markAllRead} title="Marcar tudo como lido">
                <Check className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUploadSound(f);
              e.target.value = "";
            }}
          />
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
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                        <p className="font-medium text-sm truncate">{n.title}</p>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {new Date(n.created_at).toLocaleString("pt-BR")}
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
          {soundUrl && (
            <div className="px-3 py-2 border-t text-[10px] text-muted-foreground">
              Som personalizado ativo
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};

export default AdminNotificationBell;
