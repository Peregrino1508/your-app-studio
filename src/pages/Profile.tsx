import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, LogIn, LogOut, Settings, Shield, Bell, HelpCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import UserSettingsDialog from "@/components/UserSettingsDialog";
import { toast } from "@/hooks/use-toast";

const Profile = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isLoading, signOut } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const getUserDisplayName = () => {
    if (!user?.email) return "Usuário";
    const emailName = user.email.split("@")[0];
    return emailName.charAt(0).toUpperCase() + emailName.slice(1);
  };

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
              </div>
            </div>

            <Separator />

            {/* Menu Items */}
            <div className="space-y-1">
              {/* Seu canal */}
              <button
                onClick={() => navigate("/")}
                className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
              >
                <User className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1">Seu canal</span>
              </button>

              {/* Configurações - Opens UserSettingsDialog */}
              <button
                onClick={() => setSettingsOpen(true)}
                className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
              >
                <Settings className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1">Configurações</span>
              </button>

              {/* Notificações */}
              <button
                onClick={() => {
                  toast({
                    title: "Em breve",
                    description: "Funcionalidade de notificações em desenvolvimento.",
                  });
                }}
                className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
              >
                <Bell className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1">Notificações</span>
              </button>

              {/* Ajuda e feedback */}
              <button
                onClick={() => {
                  toast({
                    title: "Em breve",
                    description: "Funcionalidade de ajuda em desenvolvimento.",
                  });
                }}
                className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
              >
                <HelpCircle className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1">Ajuda e feedback</span>
              </button>
            </div>

            {/* Logout */}
            <Separator />
            <button
              onClick={signOut}
              className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
            >
              <LogOut className="w-5 h-5 text-muted-foreground" />
              <span className="flex-1">Sair</span>
            </button>
          </div>
        )}
      </main>

      {/* User Settings Dialog - Controlled */}
      {user && (
        <UserSettingsDialog
          userId={user.id}
          userEmail={user.email || ""}
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
        />
      )}
    </div>
  );
};

export default Profile;
