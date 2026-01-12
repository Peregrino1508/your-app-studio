import { Bell, BellOff, Loader2, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { useNotificationSettings } from "@/hooks/useNotificationSettings";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";

// Custom event for test notifications
export const triggerTestNotification = (video: {
  id: string;
  title: string;
  channel_name: string;
  thumbnail: string;
  visibility: string;
}) => {
  window.dispatchEvent(new CustomEvent('test-notification', { detail: video }));
};

const NotificationSettings = () => {
  const [open, setOpen] = useState(false);
  const { isAdmin } = useAuth();
  const { notificationsEnabled, isLoading, toggleNotifications } = useNotificationSettings();
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  const handleToggle = async (enabled: boolean) => {
    setIsSaving(true);
    const success = await toggleNotifications(enabled);
    setIsSaving(false);

    if (success) {
      toast({
        title: enabled ? "Notificações ativadas" : "Notificações desativadas",
        description: enabled 
          ? "Você receberá notificações de novos vídeos."
          : "Você não receberá mais notificações de novos vídeos.",
      });
    } else {
      toast({
        title: "Erro",
        description: "Não foi possível alterar as configurações.",
        variant: "destructive",
      });
    }
  };

  const handleTestNotification = async () => {
    setIsTesting(true);

    try {
      // Get the last published video
      const { data: lastVideo, error } = await supabase
        .from('videos')
        .select('id, title, channel_name, thumbnail, visibility')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error) throw error;

      if (!lastVideo) {
        toast({
          title: "Nenhum vídeo encontrado",
          description: "Publique um vídeo primeiro para testar a notificação.",
          variant: "destructive",
        });
        return;
      }

      // Trigger test notification via custom event
      triggerTestNotification({
        id: lastVideo.id,
        title: lastVideo.title,
        channel_name: lastVideo.channel_name,
        thumbnail: lastVideo.thumbnail,
        visibility: lastVideo.visibility
      });

      toast({
        title: "Teste enviado!",
        description: `Notificação do vídeo "${lastVideo.title}"`,
      });

    } catch (error: any) {
      console.error('Error testing notification:', error);
      toast({
        title: "Erro no teste",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="w-full flex items-center gap-4 px-4 py-3 rounded-lg border border-border hover:bg-accent transition-colors text-left">
          <Bell className="w-5 h-5" />
          <span className="font-medium">Notificações</span>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Configurações de Notificações
          </DialogTitle>
          <DialogDescription>
            Gerencie suas preferências de notificações.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-card">
                <div className="flex items-center gap-3">
                  {notificationsEnabled ? (
                    <Bell className="w-5 h-5 text-primary" />
                  ) : (
                    <BellOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <Label htmlFor="new-video-notifications" className="text-sm font-medium">
                      Novos vídeos
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Receber notificação quando um novo vídeo for publicado
                    </p>
                  </div>
                </div>
                <Switch
                  id="new-video-notifications"
                  checked={notificationsEnabled}
                  onCheckedChange={handleToggle}
                  disabled={isSaving}
                />
              </div>

              {/* Test Notification - Admin Only */}
              {isAdmin && (
                <div className="p-4 rounded-lg border border-dashed border-primary/50 bg-primary/5 space-y-3">
                  <div className="flex items-center gap-2">
                    <PlayCircle className="w-4 h-4 text-primary" />
                    <Label className="text-sm font-medium">Testar Notificação</Label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Testa a notificação com o último vídeo publicado na plataforma.
                  </p>
                  
                  <Button 
                    onClick={handleTestNotification}
                    disabled={isTesting || !notificationsEnabled}
                    size="sm"
                    className="w-full"
                  >
                    {isTesting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Testando...
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-4 h-4 mr-2" />
                        Testar com último vídeo
                      </>
                    )}
                  </Button>
                  
                  {!notificationsEnabled && (
                    <p className="text-xs text-amber-500">
                      Ative as notificações para testar.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NotificationSettings;
