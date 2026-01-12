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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { useNotificationSettings } from "@/hooks/useNotificationSettings";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";

const NotificationSettings = () => {
  const [open, setOpen] = useState(false);
  const { isAdmin } = useAuth();
  const { notificationsEnabled, isLoading, toggleNotifications } = useNotificationSettings();
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testVisibility, setTestVisibility] = useState<'public' | 'private' | 'both'>('public');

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
    
    const visibilityLabels = {
      public: 'Área Pública',
      private: 'Área Privada',
      both: 'Ambas as Áreas'
    };

    try {
      // Insert a test video to trigger the realtime notification
      const { data, error } = await supabase
        .from('videos')
        .insert({
          title: `Vídeo Teste - ${visibilityLabels[testVisibility]}`,
          channel_name: 'R6Tube Player',
          thumbnail: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400',
          video_url: 'https://www.youtube.com/watch?v=test' + Date.now(),
          visibility: testVisibility,
          description: 'Vídeo de teste para verificar notificações'
        })
        .select('id')
        .single();

      if (error) throw error;

      toast({
        title: "Teste enviado!",
        description: "A notificação deve aparecer no canto superior direito.",
      });

      // Delete the test video after 2 seconds
      setTimeout(async () => {
        if (data?.id) {
          await supabase.from('videos').delete().eq('id', data.id);
        }
      }, 2000);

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
                    Simule uma notificação de novo vídeo para testar o sistema.
                  </p>
                  
                  <div className="flex gap-2">
                    <Select value={testVisibility} onValueChange={(v) => setTestVisibility(v as any)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Selecione a área" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">Área Pública</SelectItem>
                        <SelectItem value="private">Área Privada</SelectItem>
                        <SelectItem value="both">Ambas as Áreas</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Button 
                      onClick={handleTestNotification}
                      disabled={isTesting || !notificationsEnabled}
                      size="sm"
                    >
                      {isTesting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Testar"
                      )}
                    </Button>
                  </div>
                  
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
