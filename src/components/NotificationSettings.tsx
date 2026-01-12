import { Bell, BellOff, Loader2 } from "lucide-react";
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
import { useState } from "react";

const NotificationSettings = () => {
  const [open, setOpen] = useState(false);
  const { notificationsEnabled, isLoading, toggleNotifications } = useNotificationSettings();
  const [isSaving, setIsSaving] = useState(false);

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
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NotificationSettings;
