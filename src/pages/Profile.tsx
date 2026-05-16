import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, LogIn, LogOut, Shield, Settings, Database, CalendarClock, Tv, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import UserSettingsDialog from "@/components/UserSettingsDialog";
import NotificationSettings from "@/components/NotificationSettings";
import DataTransferStats from "@/components/DataTransferStats";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useChannels } from "@/hooks/useChannels";

const Profile = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isLoading, signOut } = useAuth();
  const { channels, isLoading: isLoadingChannels } = useChannels();
  const [showChannels, setShowChannels] = useState(false);

  const { data: subscription } = useQuery({
    queryKey: ["my-subscription", user?.id],
    enabled: !!user && !isAdmin,
    queryFn: async () => {
      const { data } = await supabase
        .from("mp_payments")
        .select("expires_at, plan_tier, paid_at")
        .eq("user_id", user!.id)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const getUserDisplayName = () => {
    if (!user?.email) return "Usuário";
    const emailName = user.email.split("@")[0];
    return emailName.charAt(0).toUpperCase() + emailName.slice(1);
  };

  const menuItems = [
    { icon: User, label: "Seu canal", onClick: () => {} },
  ];

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-secondary/50 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Você</h1>
        </div>
      </header>

      <main className="px-4 py-4">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !user ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-4">
              <User className="w-10 h-10 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium text-foreground mb-2">
              Faça login para acessar seu perfil
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              Gerencie sua conta e configurações
            </p>
            <Button onClick={() => navigate("/auth")} className="gap-2">
              <LogIn className="w-4 h-4" />
              Fazer Login
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Profile Header */}
            <div className="flex items-center gap-4 py-4">
              <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-foreground">
                  {getUserDisplayName().charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-semibold">{getUserDisplayName()}</h2>
                <p className="text-sm text-muted-foreground">{user.email}</p>
                {isAdmin && (
                  <div className="flex items-center gap-1 mt-1">
                    <Shield className="w-3 h-3 text-primary" />
                    <span className="text-xs text-primary font-medium">Administrador</span>
                  </div>
                )}
                {!isAdmin && subscription?.expires_at && (
                  <div className="flex items-center gap-1 mt-1">
                    <CalendarClock className="w-3 h-3 text-primary" />
                    <span className="text-xs text-muted-foreground">
                      Vence em <span className="font-semibold text-foreground">{new Date(subscription.expires_at).toLocaleDateString('pt-BR')}</span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {!isAdmin && subscription?.expires_at && (() => {
              const exp = new Date(subscription.expires_at);
              const now = new Date();
              const expired = exp < now;
              const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              return (
                <div className={`rounded-xl border p-4 flex items-start gap-3 ${expired ? 'border-destructive/40 bg-destructive/5' : 'border-primary/30 bg-primary/5'}`}>
                  <CalendarClock className={`w-5 h-5 mt-0.5 ${expired ? 'text-destructive' : 'text-primary'}`} />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">
                      {expired ? 'Sua assinatura expirou' : 'Sua assinatura está ativa'}
                    </p>
                    <p className={`text-sm ${expired ? 'text-destructive' : 'text-foreground/80'}`}>
                      {expired ? 'Expirou em ' : 'Vence em '}
                      <span className="font-medium">{exp.toLocaleDateString('pt-BR')}</span>
                      {!expired && daysLeft >= 0 && (
                        <span className="text-muted-foreground"> • {daysLeft} {daysLeft === 1 ? 'dia restante' : 'dias restantes'}</span>
                      )}
                    </p>
                    {expired && (
                      <Button size="sm" className="mt-3" onClick={() => navigate('/subscribe')}>
                        Renovar agora
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()}

            <Separator />

            {/* Menu Items */}
            <div className="space-y-1">
              {/* Seu canal */}
              <button
                onClick={() => {}}
                className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
              >
                <User className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1">Seu canal</span>
              </button>

              {/* Todos os Canais Existentes */}
              <button
                onClick={() => setShowChannels(true)}
                className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
              >
                <Tv className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1">Todos os Canais Existentes</span>
                <span className="text-xs text-muted-foreground">{channels.length}</span>
              </button>

              {/* Notificações */}
              <NotificationSettings />

              {/* Configurações com UserSettingsDialog */}
              <UserSettingsDialog 
                userId={user.id} 
                userEmail={user.email || ''} 
                userName={getUserDisplayName()}
                trigger={
                  <button className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left">
                    <Settings className="w-5 h-5 text-muted-foreground" />
                    <span className="flex-1">Configurações</span>
                  </button>
                }
              />
            </div>

            {/* Estatísticas de Transferência - Apenas Admin */}
            {isAdmin && (
              <div className="mt-6">
                <DataTransferStats />
              </div>
            )}

          </div>
        )}
      </main>

      <Dialog open={showChannels} onOpenChange={setShowChannels}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Todos os Canais Existentes</DialogTitle>
          </DialogHeader>
          {isLoadingChannels ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : channels.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              Nenhum canal cadastrado ainda
            </p>
          ) : (
            <div className="space-y-1">
              {channels.map((channel) => (
                <button
                  key={channel.id}
                  onClick={() => {
                    setShowChannels(false);
                    navigate(`/channel/${channel.id}`);
                  }}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors text-left"
                >
                  {channel.avatar_url ? (
                    <img
                      src={channel.avatar_url}
                      alt={channel.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Tv className="w-5 h-5 text-primary" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{channel.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {channel.subscriber_count || 0} inscritos
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
