import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, LogIn, LogOut, Settings, Shield, Bell, HelpCircle, Moon, Sun } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const Profile = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isLoading, signOut } = useAuth();

  const getUserDisplayName = () => {
    if (!user?.email) return "Usuário";
    const emailName = user.email.split("@")[0];
    return emailName.charAt(0).toUpperCase() + emailName.slice(1);
  };

  const menuItems = [
    { icon: User, label: "Seu canal", onClick: () => {} },
    { icon: Settings, label: "Configurações", onClick: () => {} },
    { icon: Bell, label: "Notificações", onClick: () => {} },
    { icon: HelpCircle, label: "Ajuda e feedback", onClick: () => {} },
  ];

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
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
              {menuItems.map((item, index) => (
                <button
                  key={index}
                  onClick={item.onClick}
                  className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
                >
                  <item.icon className="w-5 h-5 text-muted-foreground" />
                  <span className="flex-1">{item.label}</span>
                </button>
              ))}
            </div>

            <Separator />

            {/* Logout Button */}
            <Button
              variant="ghost"
              className="w-full justify-start gap-4 px-4 py-3 h-auto text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={signOut}
            >
              <LogOut className="w-5 h-5" />
              Sair da conta
            </Button>
          </div>
        )}
      </main>

      <BottomNav activeTab="profile" onTabChange={(tab) => {
        if (tab === "home") navigate("/");
        else if (tab === "shorts") navigate("/search");
        else if (tab === "create") navigate("/create");
        else if (tab === "subscriptions") navigate("/library");
      }} />
    </div>
  );
};

export default Profile;
