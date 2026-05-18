import { useNavigate, useLocation } from "react-router-dom";
import { Home, Search, PlusSquare, Library, User, X, LogOut, LogIn, Settings, Users, History, Tv, CalendarClock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentClient } from "@/hooks/useClients";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import PlatformSettings from "@/components/PlatformSettings";
import UserRegistrationAdmin from "@/components/UserRegistrationAdmin";
import SubadminRegistrationAdmin from "@/components/SubadminRegistrationAdmin";
import ClientRegistrationAdmin from "@/components/ClientRegistrationAdmin";
import AllUsersAdmin from "@/components/AllUsersAdmin";
import UserSettingsDialog from "@/components/UserSettingsDialog";
import MercadoPagoSettings from "@/components/MercadoPagoSettings";

interface AppSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  showManager?: boolean;
  onToggleManager?: () => void;
  onGoHome?: () => void;
}

const AppSidebar = ({ isOpen, onClose, showManager, onToggleManager, onGoHome }: AppSidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, isSubadmin, canManage } = useAuth() as any;
  const { currentClient } = useCurrentClient();
  // Total users count (admin only)
  const { data: totalUsers } = useQuery({
    queryKey: ["total-users-count"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_total_users_count");
      if (error) throw error;
      return data as number;
    },
    enabled: isAdmin,
  });

  // Subscription expiry for non-admin users
  const { data: mySubscription } = useQuery({
    queryKey: ["sidebar-my-subscription", user?.id],
    enabled: !!user && !isAdmin,
    queryFn: async () => {
      const { data } = await supabase
        .from("mp_payments")
        .select("expires_at")
        .eq("user_id", user!.id)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const navItems = [
    { id: "home", path: "/", icon: Home, label: "Início" },
    { id: "search", path: "/search", icon: Search, label: "Buscar" },
    { id: "history", path: "/history", icon: History, label: "Histórico" },
    { id: "subscriptions", path: "/subscriptions", icon: Tv, label: "Inscrições" },
    { id: "create", path: "/create", icon: PlusSquare, label: "Criar", adminOnly: true },
    { id: "library", path: "/library", icon: Library, label: "Biblioteca" },
    { id: "profile", path: "/profile", icon: User, label: "Você" },
  ];

  const filteredItems = navItems.filter(item => !item.adminOnly || canManage);

  const handleNavigation = (path: string, id: string) => {
    if (id === "home" && onGoHome) {
      onGoHome();
      onClose();
      return;
    }
    navigate(path);
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-background border-r border-border z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between h-14 px-4 border-b border-border">
          <span className="text-lg font-semibold">Menu</span>
          <button
            onClick={onClose}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1">
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.path;
            
            return (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.path, item.id)}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-lg transition-colors text-left ${
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "hover:bg-accent text-foreground"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Admin Section (admin or subadmin) */}
        {canManage && (
          <div className="px-4 py-3 border-t border-border overflow-y-auto flex-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {isAdmin ? "Administração" : "Meu Painel"}
            </span>
            
            {/* Total Users - super admin only */}
            {isAdmin && (
              <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-secondary mt-2">
                <Users className="w-5 h-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{totalUsers ?? 0}</span>
                  <span className="text-xs text-muted-foreground">usuários</span>
                </div>
              </div>
            )}

            {/* 2cm space after counter */}
            <div className="h-8" />

            {/* Painel Admin */}
            <div className="px-2">
              <button
                onClick={() => {
                  if (onToggleManager) {
                    onToggleManager();
                  } else {
                    navigate("/?showAdmin=true");
                  }
                  onClose();
                }}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-lg border border-border transition-colors text-left ${
                  showManager 
                    ? "bg-primary text-primary-foreground border-primary" 
                    : "hover:bg-accent text-foreground"
                }`}
              >
                <Settings className="w-5 h-5" />
                <span className="font-medium">{showManager ? "Ocultar Painel" : "Painel Admin"}</span>
              </button>
            </div>

            {/* Cadastrar Usuário */}
            <div className="px-2 mt-1">
              <UserRegistrationAdmin />
            </div>

            {/* Configurações de Logo — super admin only */}
            {isAdmin && (
              <div className="px-2 mt-1">
                <PlatformSettings />
              </div>
            )}

            {/* 2cm space */}
            <div className="h-8" />

            {/* Cadastrar Cliente — oculto */}
            {false && (
              <div className="px-2">
                <ClientRegistrationAdmin />
              </div>
            )}

            {/* Mercado Pago — super admin only */}
            {isAdmin && (
              <div className="px-2">
                <MercadoPagoSettings />
              </div>
            )}

            {/* Todos os Usuários */}
            <div className="px-2 mt-1">
              <AllUsersAdmin />
            </div>

            {/* Cadastrar Admin (subadmin) — super admin only */}
            {isAdmin && (
              <div className="px-2 mt-1">
                <SubadminRegistrationAdmin />
              </div>
            )}

          </div>
        )}

        {/* User Info / Auth Button at Bottom */}
        <div className="mt-auto p-4 border-t border-border space-y-3 bg-background">
          {user ? (
            <>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                  <span className="text-sm font-bold text-primary-foreground">
                    {currentClient?.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {currentClient?.name || user.email?.split("@")[0]}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>
                {user && (
                  <UserSettingsDialog 
                    userId={user.id} 
                    userEmail={user.email || ""} 
                    userName={currentClient?.name}
                  />
                )}
              </div>
              {!isAdmin && mySubscription?.expires_at && (() => {
                const exp = new Date(mySubscription.expires_at);
                const expired = exp < new Date();
                return (
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${expired ? 'border-destructive/40 bg-destructive/5' : 'border-primary/30 bg-primary/5'}`}>
                    <CalendarClock className={`w-4 h-4 shrink-0 ${expired ? 'text-destructive' : 'text-primary'}`} />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        {expired ? 'Conta expirada' : 'Conta vence em'}
                      </span>
                      <span className={`text-xs font-semibold truncate ${expired ? 'text-destructive' : 'text-foreground'}`}>
                        {exp.toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                );
              })()}
              <button
                onClick={() => {
                  supabase.auth.signOut();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="font-medium">Sair</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                navigate("/auth");
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span className="font-medium">Entrar</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default AppSidebar;
