import { useState, useMemo, useEffect } from "react";
import { Users, Clock, Check, X, Loader2, RefreshCw, UserCheck, UserX, ChevronDown, Trash2, Search, Settings, CalendarClock, RotateCw, CalendarIcon, Link2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useChannels } from "@/hooks/useChannels";
import { useUserAccessSettings, AccessMode } from "@/hooks/useUserAccessSettings";
import { useUserChannels } from "@/hooks/useUserChannels";

interface UserWithDetails {
  id: string;
  user_id: string;
  status: string;
  created_by_admin?: string | null;
  created_at: string;
  approved_at: string | null;
  accessMode?: AccessMode;
  expires_at?: string | null;
  plan_tier?: string | null;
  profile?: {
    first_name: string;
    last_name: string;
    phone: string | null;
    address: string | null;
    cep: string | null;
    neighborhood: string | null;
    state: string | null;
  } | null;
  email?: string;
  isSubadmin?: boolean;
  paymentStatus?: 'paid' | 'pending' | null;
}



const AllUsersAdmin = () => {
  const [open, setOpen] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserWithDetails | null>(null);
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsUser, setSettingsUser] = useState<UserWithDetails | null>(null);
  const [channelSearchQuery, setChannelSearchQuery] = useState("");
  const [renewUser, setRenewUser] = useState<UserWithDetails | null>(null);
  const [renewDate, setRenewDate] = useState<Date | undefined>(undefined);
  const [isRenewing, setIsRenewing] = useState(false);
  const { user, isAdmin, isSubadmin } = useAuth();
  const queryClient = useQueryClient();
  const { channels } = useChannels();

  // Hooks for the selected user's settings
  const { 
    accessSettings, 
    updateAccessMode, 
    isLoading: accessSettingsLoading 
  } = useUserAccessSettings(settingsUser?.user_id || null);
  
  const { 
    userChannels, 
    addChannelToUser, 
    removeChannelFromUser, 
    isChannelAssigned,
    isLoading: userChannelsLoading 
  } = useUserChannels(settingsUser?.user_id || null);

  const [localAccessMode, setLocalAccessMode] = useState<AccessMode>('public_only');

  useEffect(() => {
    if (accessSettings) {
      setLocalAccessMode(accessSettings.access_mode);
    } else {
      setLocalAccessMode('public_only');
    }
  }, [accessSettings]);

  // Pre-fill renew date with current expiry (or tomorrow if none/expired)
  useEffect(() => {
    if (renewUser) {
      const cur = renewUser.expires_at ? new Date(renewUser.expires_at) : null;
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      setRenewDate(cur && cur > new Date() ? cur : tomorrow);
    }
  }, [renewUser]);

  const { data: allUsers, isLoading, refetch } = useQuery({
    queryKey: ["all-users-admin", user?.id, isAdmin],
    queryFn: async () => {
      // Get all user statuses
      const { data: statuses, error } = await supabase
        .from("user_status")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const visibleStatuses = (statuses || []).filter((status) => {
        if (!isAdmin) return true;
        return !status.created_by_admin || status.created_by_admin === user?.id;
      });

      // Get profiles for these users
      const userIds = visibleStatuses.map(s => s.user_id);
      
      if (userIds.length === 0) return { pending: [], approved: [], rejected: [] };

      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name, phone, address, cep, neighborhood, state")
        .in("user_id", userIds);

      // Get emails for each user using the admin function
      const emailPromises = userIds.map(async (userId) => {
        const { data: email } = await supabase.rpc('get_user_email_for_admin', { p_user_id: userId });
        return { userId, email };
      });
      const emailResults = await Promise.all(emailPromises);
      const emailMap = new Map(emailResults.map(r => [r.userId, r.email]));

      // Get access settings for all users
      const { data: accessSettings } = await supabase
        .from("user_access_settings")
        .select("user_id, access_mode")
        .in("user_id", userIds);

      const accessMap = new Map(accessSettings?.map(a => [a.user_id, a.access_mode]) || []);

      // Get all payments per user (approved + pending)
      const { data: payments } = await supabase
        .from("mp_payments")
        .select("user_id, expires_at, plan_tier, status, created_at")
        .in("user_id", userIds)
        .order("created_at", { ascending: false });

      const paymentMap = new Map<string, { expires_at: string | null; plan_tier: string | null }>();
      const paidSet = new Set<string>();
      const hasPendingSet = new Set<string>();
      (payments || []).forEach(p => {
        if (!p.user_id) return;
        if (p.status === 'approved') {
          paidSet.add(p.user_id);
          if (!paymentMap.has(p.user_id)) {
            paymentMap.set(p.user_id, { expires_at: p.expires_at, plan_tier: p.plan_tier });
          }
        } else if (p.status === 'pending') {
          hasPendingSet.add(p.user_id);
        }
      });

      // Get subadmin roles
      const { data: rolesData } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", userIds)
        .eq("role", "subadmin" as any);
      const subadminSet = new Set((rolesData || []).map(r => r.user_id));

      // Map profiles to statuses
      const usersWithProfiles: UserWithDetails[] = visibleStatuses.map(status => {
        const profile = profiles?.find(p => p.user_id === status.user_id);
        const pay = paymentMap.get(status.user_id);
        const isPaid = paidSet.has(status.user_id);
        return {
          ...status,
          profile: profile || null,
          email: emailMap.get(status.user_id) || null,
          accessMode: (accessMap.get(status.user_id) || 'public_only') as AccessMode,
          expires_at: pay?.expires_at || null,
          plan_tier: pay?.plan_tier || null,
          isSubadmin: subadminSet.has(status.user_id),
          paymentStatus: isPaid ? 'paid' : (hasPendingSet.has(status.user_id) ? 'pending' : null),
        };
      });

      // Separate by status
      const pending = usersWithProfiles.filter(u => u.status === 'pending');
      const approved = usersWithProfiles.filter(u => u.status === 'approved');
      const rejected = usersWithProfiles.filter(u => u.status === 'rejected');

      return { pending, approved, rejected };
    },
    refetchOnMount: true,
    staleTime: 30000,
  });

  const handleApprove = async (statusId: string) => {
    setProcessingId(statusId);
    try {
      const { error } = await supabase
        .from("user_status")
        .update({
          status: "approved",
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
        })
        .eq("id", statusId);

      if (error) throw error;

      toast({
        title: "Usuário aprovado!",
        description: "O usuário agora tem acesso à plataforma.",
      });

      queryClient.invalidateQueries({ queryKey: ["all-users-admin"] });
      queryClient.invalidateQueries({ queryKey: ["pending-users"] });
      queryClient.invalidateQueries({ queryKey: ["total-users-count"] });
    } catch (error) {
      console.error("Error approving user:", error);
      toast({
        title: "Erro ao aprovar usuário",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (statusId: string) => {
    setProcessingId(statusId);
    try {
      const { error } = await supabase
        .from("user_status")
        .update({
          status: "rejected",
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
        })
        .eq("id", statusId);

      if (error) throw error;

      toast({
        title: "Usuário rejeitado",
        description: "O acesso do usuário foi negado.",
      });

      queryClient.invalidateQueries({ queryKey: ["all-users-admin"] });
      queryClient.invalidateQueries({ queryKey: ["pending-users"] });
    } catch (error) {
      console.error("Error rejecting user:", error);
      toast({
        title: "Erro ao rejeitar usuário",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    
    setDeletingId(userToDelete.id);
    try {
      // Call edge function to delete user and all related data
      const { data, error } = await supabase.functions.invoke('delete-user-by-email', {
        body: { userId: userToDelete.user_id }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({
        title: "Usuário deletado!",
        description: `O usuário e todos os dados relacionados foram removidos.`,
      });

      queryClient.invalidateQueries({ queryKey: ["all-users-admin"] });
      queryClient.invalidateQueries({ queryKey: ["total-users-count"] });
      setUserToDelete(null);
    } catch (error) {
      console.error("Error deleting user:", error);
      toast({
        title: "Erro ao deletar usuário",
        description: "Ocorreu um erro ao tentar deletar o usuário.",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleRenewUser = async () => {
    if (!renewUser || !renewDate) return;
    setIsRenewing(true);
    try {
      // New expiry: end of selected day (23:59:59)
      const newExpiry = new Date(renewDate);
      newExpiry.setHours(23, 59, 59, 999);

      // Find latest approved payment for this user
      const { data: latest, error: fetchError } = await supabase
        .from("mp_payments")
        .select("id, expires_at, plan_tier, amount_cents, email, name")
        .eq("user_id", renewUser.user_id)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (latest) {
        const { error: updErr } = await supabase
          .from("mp_payments")
          .update({ expires_at: newExpiry.toISOString() })
          .eq("id", latest.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase
          .from("mp_payments")
          .insert({
            user_id: renewUser.user_id,
            email: renewUser.email || "manual@renewal",
            name: renewUser.profile
              ? `${renewUser.profile.first_name} ${renewUser.profile.last_name}`
              : "Renovação manual",
            plan_tier: "manual",
            amount_cents: 0,
            status: "approved",
            paid_at: new Date().toISOString(),
            expires_at: newExpiry.toISOString(),
          });
        if (insErr) throw insErr;
      }

      // Ensure user is approved
      if (renewUser.status !== "approved") {
        await supabase
          .from("user_status")
          .update({
            status: "approved",
            approved_by: user?.id,
            approved_at: new Date().toISOString(),
          })
          .eq("id", renewUser.id);
      }

      // Insert admin notification about manual renewal
      const userName = renewUser.profile
        ? `${renewUser.profile.first_name} ${renewUser.profile.last_name}`
        : renewUser.email || "Usuário";
      await supabase.from("admin_notifications").insert({
        type: "payment",
        title: "Renovação manual",
        message: `Usuário ${userName} foi renovado manualmente pelo admin, e pagou R$ 0,00.`,
        user_id: renewUser.user_id,
      });

      toast({
        title: "Usuário renovado!",
        description: `Acesso válido até ${newExpiry.toLocaleDateString("pt-BR")}.`,
      });

      queryClient.invalidateQueries({ queryKey: ["all-users-admin"] });
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      setRenewUser(null);
      setRenewDate(undefined);
    } catch (error: any) {
      console.error("Error renewing user:", error);
      toast({
        title: "Erro ao renovar usuário",
        description: error?.message,
        variant: "destructive",
      });
    } finally {
      setIsRenewing(false);
    }
  };

  const toggleUserExpanded = (userId: string) => {
    setExpandedUsers(prev => {
      const newSet = new Set(prev);
      if (newSet.has(userId)) {
        newSet.delete(userId);
      } else {
        newSet.add(userId);
      }
      return newSet;
    });
  };

  const handleSaveAccessMode = async () => {
    const result = await updateAccessMode(localAccessMode);
    if (result.success) {
      toast({
        title: "Modo de acesso atualizado!",
        description: "As configurações do usuário foram salvas.",
      });
    } else {
      toast({
        title: "Erro ao salvar",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleAddChannel = async (channelId: string) => {
    const result = await addChannelToUser(channelId);
    if (result.success) {
      toast({
        title: "Canal adicionado!",
        description: "O canal foi atribuído ao usuário.",
      });
    } else {
      toast({
        title: "Erro ao adicionar canal",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleRemoveChannel = async (channelId: string) => {
    const result = await removeChannelFromUser(channelId);
    if (result.success) {
      toast({
        title: "Canal removido!",
        description: "O canal foi removido do usuário.",
      });
    } else {
      toast({
        title: "Erro ao remover canal",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const pendingCount = allUsers?.pending?.length || 0;
  const approvedCount = allUsers?.approved?.length || 0;
  const rejectedCount = allUsers?.rejected?.length || 0;

  // Filter users by search query
  const filterUsers = (users: UserWithDetails[] | undefined) => {
    if (!users || !searchQuery.trim()) return users || [];
    const query = searchQuery.toLowerCase().trim();
    return users.filter(u => {
      const fullName = u.profile 
        ? `${u.profile.first_name} ${u.profile.last_name}`.toLowerCase()
        : "usuário";
      const email = u.email?.toLowerCase() || "";
      return fullName.includes(query) || email.includes(query);
    });
  };

  const filteredPending = useMemo(() => filterUsers(allUsers?.pending), [allUsers?.pending, searchQuery]);
  const filteredApproved = useMemo(() => filterUsers(allUsers?.approved), [allUsers?.approved, searchQuery]);
  const filteredRejected = useMemo(() => filterUsers(allUsers?.rejected), [allUsers?.rejected, searchQuery]);

  // Filter channels for assignment
  const filteredChannels = useMemo(() => {
    if (!channels || !channelSearchQuery.trim()) return channels || [];
    const query = channelSearchQuery.toLowerCase().trim();
    return channels.filter(c => c.name.toLowerCase().includes(query));
  }, [channels, channelSearchQuery]);

  const renderUserCard = (userItem: UserWithDetails, showActions: boolean = false) => (
    <Collapsible
      key={userItem.id}
      open={expandedUsers.has(userItem.id)}
      onOpenChange={() => toggleUserExpanded(userItem.id)}
    >
      <div className="p-3 bg-secondary rounded-lg">
        <div className="flex items-center justify-between">
          <CollapsibleTrigger asChild>
            <button className="flex-1 text-left flex items-center gap-2 flex-wrap">
              <ChevronDown className={`w-4 h-4 transition-transform ${expandedUsers.has(userItem.id) ? 'rotate-180' : ''}`} />
              <span className="font-medium">
                {userItem.profile
                  ? `${userItem.profile.first_name} ${userItem.profile.last_name}`
                  : "Usuário"}
              </span>
              {userItem.isSubadmin && (
                <Badge className="text-xs bg-green-200 text-green-900 hover:bg-green-200 border-transparent">
                  Subadmin
                </Badge>
              )}
              {userItem.paymentStatus === 'paid' && (
                <Badge className="text-xs bg-green-600 text-white hover:bg-green-600 border-transparent">
                  Pago
                </Badge>
              )}
              {userItem.paymentStatus === 'pending' && (
                <Badge className="text-xs bg-amber-500 text-white hover:bg-amber-500 border-transparent">
                  Pendente
                </Badge>
              )}
              {userItem.status === 'approved' && userItem.accessMode && (
                <Badge 
                  variant="outline" 
                  className={`text-xs ${
                    userItem.accessMode === 'both' 
                      ? 'border-purple-500 text-purple-600' 
                      : userItem.accessMode === 'private_only' 
                        ? 'border-blue-500 text-blue-600' 
                        : userItem.accessMode === 'specific_only'
                          ? 'border-orange-500 text-orange-600'
                          : 'border-green-500 text-green-600'
                  }`}
                >
                  {userItem.accessMode === 'both' 
                    ? 'Ambas' 
                    : userItem.accessMode === 'private_only' 
                      ? 'Privada' 
                      : userItem.accessMode === 'specific_only'
                        ? 'Específica'
                        : 'Pública'}
                </Badge>
              )}
            </button>
          </CollapsibleTrigger>
          
          <div className="flex items-center gap-2 ml-4">
            {showActions && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => handleReject(userItem.id)}
                  disabled={processingId === userItem.id}
                >
                  {processingId === userItem.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <X className="w-4 h-4" />
                  )}
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleApprove(userItem.id)}
                  disabled={processingId === userItem.id}
                >
                  {processingId === userItem.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </Button>
              </>
            )}
            {userItem.status === 'approved' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-green-500/50 text-green-600 hover:bg-green-500 hover:text-white"
                  title="Renovar acesso"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenewUser(userItem);
                  }}
                >
                  <RotateCw className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSettingsUser(userItem);
                  }}
                >
                  <Settings className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-blue-500/50 text-blue-600 hover:bg-blue-500 hover:text-white"
                  title="Copiar link de redefinição de senha"
                  onClick={async (e) => {
                    e.stopPropagation();
                    // Sempre usar o domínio público publicado (não o preview do Lovable,
                    // que exige login no workspace e mostra "Access denied" para o cliente).
                    const host = window.location.hostname;
                    const isPreview =
                      host.includes("lovableproject.com") ||
                      host.includes("lovable.app") && host.startsWith("id-preview--") ||
                      host === "localhost" ||
                      host === "127.0.0.1";
                    const publicOrigin = isPreview
                      ? "https://r6tubeplayer.lovable.app"
                      : window.location.origin;
                    const link = `${publicOrigin}/reset-password`;
                    try {
                      await navigator.clipboard.writeText(link);
                      toast({
                        title: "Link copiado!",
                        description: "Envie ao usuário. Ele digita o e-mail cadastrado e recebe o link para criar uma nova senha.",
                      });
                    } catch {
                      toast({
                        title: "Não foi possível copiar",
                        description: link,
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <Link2 className="w-4 h-4" />
                </Button>
              </>
            )}
            {isAdmin && userItem.email !== 'osprepara2@gmail.com' && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10"
                onClick={(e) => {
                  e.stopPropagation();
                  setUserToDelete(userItem);
                }}
                disabled={deletingId === userItem.id}
              >
                {deletingId === userItem.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </Button>
            )}
          </div>
        </div>

        <CollapsibleContent className="mt-3 space-y-1 text-sm">
          {userItem.email && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Email:</span> {userItem.email}
            </p>
          )}
          {userItem.profile?.phone && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Telefone:</span> {userItem.profile.phone}
            </p>
          )}
          {userItem.profile?.address && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Endereço:</span> {userItem.profile.address}
            </p>
          )}
          {userItem.profile?.cep && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">CEP:</span> {userItem.profile.cep}
            </p>
          )}
          {userItem.profile?.neighborhood && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Bairro:</span> {userItem.profile.neighborhood}
            </p>
          )}
          {userItem.profile?.state && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Estado:</span> {userItem.profile.state}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            Cadastrado em {new Date(userItem.created_at).toLocaleDateString('pt-BR')} às {new Date(userItem.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </p>
          {userItem.approved_at && (
            <p className="text-xs text-muted-foreground">
              {userItem.status === 'approved' ? 'Aprovado' : 'Rejeitado'} em {new Date(userItem.approved_at).toLocaleDateString('pt-BR')}
            </p>
          )}
          {userItem.expires_at && (() => {
            const exp = new Date(userItem.expires_at);
            const expired = exp < new Date();
            return (
              <p className={`text-xs font-medium flex items-center gap-1 mt-1 ${expired ? 'text-destructive' : 'text-green-600'}`}>
                <CalendarClock className="w-3 h-3" />
                {expired ? 'Expirado em ' : 'Válido até '}
                {exp.toLocaleDateString('pt-BR')}
                {userItem.plan_tier && ` • ${userItem.plan_tier}`}
              </p>
            );
          })()}
        </CollapsibleContent>
      </div>
    </Collapsible>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-start gap-3 relative"
          >
            <Users className="w-5 h-5" />
            <span>Todos Usuários</span>
            {pendingCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
              >
                {pendingCount}
              </Badge>
            )}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Todos os Usuários
            </DialogTitle>
            <DialogDescription>
              Visualize e gerencie todos os usuários cadastrados na plataforma.
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-between items-center">
            <div className="flex gap-2 text-xs">
              <Badge variant="secondary">{pendingCount} pendentes</Badge>
              <Badge variant="default">{approvedCount} aprovados</Badge>
              {rejectedCount > 0 && <Badge variant="destructive">{rejectedCount} rejeitados</Badge>}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                {/* Pending Users */}
                {filteredPending.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2 text-amber-500">
                      <Clock className="w-4 h-4" />
                      Aguardando Aprovação ({filteredPending.length})
                    </h4>
                    {filteredPending.map(u => renderUserCard(u, true))}
                  </div>
                )}

                {/* Approved Users */}
                {filteredApproved.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2 text-green-500">
                      <UserCheck className="w-4 h-4" />
                      Aprovados ({filteredApproved.length})
                    </h4>
                    {filteredApproved.map(u => renderUserCard(u))}
                  </div>
                )}

                {/* Rejected Users */}
                {filteredRejected.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2 text-red-500">
                      <UserX className="w-4 h-4" />
                      Rejeitados ({filteredRejected.length})
                    </h4>
                    {filteredRejected.map(u => renderUserCard(u, true))}
                  </div>
                )}

                {/* No users found */}
                {!filteredPending.length && !filteredApproved.length && !filteredRejected.length && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>{searchQuery ? "Nenhum usuário encontrado" : "Nenhum usuário cadastrado"}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!userToDelete} onOpenChange={() => setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deletar Usuário</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja deletar o usuário{" "}
              <strong>
                {userToDelete?.profile
                  ? `${userToDelete.profile.first_name} ${userToDelete.profile.last_name}`
                  : "Usuário"}
              </strong>
              ? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Deletar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* User Settings Dialog */}
      <Dialog open={!!settingsUser} onOpenChange={() => setSettingsUser(null)}>
        <DialogContent className="sm:max-w-md max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configurações do Usuário
            </DialogTitle>
            <DialogDescription>
              {settingsUser?.profile 
                ? `${settingsUser.profile.first_name} ${settingsUser.profile.last_name}`
                : "Usuário"}
              {settingsUser?.email && ` - ${settingsUser.email}`}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-6 pr-2">
            {/* Access Mode Section */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Modo de Acesso</h4>
              {accessSettingsLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : (
                <>
                  <RadioGroup
                    value={localAccessMode}
                    onValueChange={(value) => setLocalAccessMode(value as AccessMode)}
                    className="space-y-2"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="public_only" id="public_only" />
                      <Label htmlFor="public_only" className="cursor-pointer">
                        Somente Área Pública
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="private_only" id="private_only" />
                      <Label htmlFor="private_only" className="cursor-pointer">
                        Somente Área Privada
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="both" id="both" />
                      <Label htmlFor="both" className="cursor-pointer">
                        Ambas as Áreas
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="specific_only" id="specific_only" />
                      <Label htmlFor="specific_only" className="cursor-pointer">
                        Usuário Específico
                      </Label>
                    </div>
                  </RadioGroup>
                  <Button
                    size="sm"
                    onClick={handleSaveAccessMode}
                    disabled={accessSettings?.access_mode === localAccessMode && !!accessSettings}
                  >
                    Salvar Modo de Acesso
                  </Button>
                </>
              )}
            </div>

            {/* User Channels Section */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Canais Atribuídos</h4>
              
              {localAccessMode === 'public_only' ? (
                <div className="border border-muted rounded-lg p-3 bg-muted/20">
                  <p className="text-xs text-muted-foreground italic">
                    Canais específicos só podem ser atribuídos para usuários com acesso à área privada, ambas as áreas ou "Usuário Específico".
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Altere o modo de acesso para "Somente Área Privada", "Ambas as Áreas" ou "Usuário Específico" para habilitar esta opção.
                  </p>
                </div>
              ) : userChannelsLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : (
                <>
                  {/* Assigned Private Channels Box */}
                  <div className="border border-purple-500/30 rounded-lg p-3 bg-purple-500/5">
                    <h5 className="text-sm font-medium text-purple-400 mb-2 flex items-center gap-2">
                      🔒 Vídeos Área Privada
                    </h5>
                    {userChannels.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {userChannels.map(uc => {
                          const channel = channels?.find(c => c.id === uc.channel_id);
                          return (
                            <Badge key={uc.id} variant="secondary" className="flex items-center gap-1 bg-purple-500/20 border-purple-500/30">
                              {channel?.name || "Canal desconhecido"}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-4 w-4 p-0 hover:bg-destructive/20"
                                onClick={() => handleRemoveChannel(uc.channel_id)}
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </Badge>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        Nenhum canal atribuído à área privada
                      </p>
                    )}
                  </div>

                  {/* Channel Select Dropdown */}
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Adicionar canal à área privada:</p>
                    <Select
                      onValueChange={(channelId) => {
                        if (channelId && !isChannelAssigned(channelId)) {
                          handleAddChannel(channelId);
                        }
                      }}
                    >
                      <SelectTrigger className="w-full bg-background">
                        <SelectValue placeholder="Selecione um canal..." />
                      </SelectTrigger>
                      <SelectContent className="bg-background border border-border z-50">
                        {filteredChannels.length > 0 ? (
                          filteredChannels
                            .filter(channel => !isChannelAssigned(channel.id))
                            .map(channel => (
                              <SelectItem 
                                key={channel.id} 
                                value={channel.id}
                                className="cursor-pointer"
                              >
                                <div className="flex items-center gap-2">
                                  {channel.avatar_url ? (
                                    <img
                                      src={channel.avatar_url}
                                      alt={channel.name}
                                      className="w-5 h-5 rounded-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                                      {channel.name.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <span>{channel.name}</span>
                                </div>
                              </SelectItem>
                            ))
                        ) : (
                          <div className="p-2 text-sm text-muted-foreground text-center">
                            Nenhum canal disponível
                          </div>
                        )}
                        {filteredChannels.filter(channel => !isChannelAssigned(channel.id)).length === 0 && filteredChannels.length > 0 && (
                          <div className="p-2 text-sm text-muted-foreground text-center">
                            Todos os canais já estão atribuídos
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Renew User Dialog */}
      <Dialog
        open={!!renewUser}
        onOpenChange={(o) => {
          if (!o) {
            setRenewUser(null);
            setRenewDate(undefined);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCw className="w-5 h-5 text-green-600" />
              Renovar Acesso
            </DialogTitle>
            <DialogDescription>
              {renewUser?.profile
                ? `${renewUser.profile.first_name} ${renewUser.profile.last_name}`
                : "Usuário"}
              {renewUser?.email && ` — ${renewUser.email}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {renewUser?.expires_at && (
              <div className="text-sm bg-muted/40 rounded-md p-3">
                <span className="text-muted-foreground">Validade atual: </span>
                <span className="font-medium">
                  {new Date(renewUser.expires_at).toLocaleDateString("pt-BR")}
                </span>
              </div>
            )}

            <div className="space-y-2">
              <Label>Nova data de vencimento</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !renewDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {renewDate
                      ? renewDate.toLocaleDateString("pt-BR", {
                          weekday: "long",
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })
                      : "Escolher data..."}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 z-50 bg-background" align="start">
                  <Calendar
                    mode="single"
                    selected={renewDate}
                    onSelect={setRenewDate}
                    disabled={(date) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      return date < today;
                    }}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: "Amanhã", days: 1 },
                { label: "+7 dias", days: 7 },
                { label: "+15 dias", days: 15 },
                { label: "+30 dias", days: 30 },
                { label: "+90 dias", days: 90 },
                { label: "+1 ano", days: 365 },
              ].map((p) => (
                <Button
                  key={p.label}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const base = new Date();
                    const cur = renewUser?.expires_at ? new Date(renewUser.expires_at) : null;
                    const start = cur && cur > base ? cur : base;
                    const d = new Date(start);
                    d.setDate(d.getDate() + p.days);
                    d.setHours(0, 0, 0, 0);
                    setRenewDate(d);
                  }}
                >
                  {p.label}
                </Button>
              ))}
            </div>

            {renewDate && (
              <div className="text-sm bg-green-500/10 border border-green-500/30 rounded-md p-3">
                <span className="text-muted-foreground">Nova validade: </span>
                <span className="font-semibold text-green-600">
                  {renewDate.toLocaleDateString("pt-BR")}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setRenewUser(null);
                  setRenewDate(undefined);
                }}
                disabled={isRenewing}
              >
                Cancelar
              </Button>
              <Button onClick={handleRenewUser} disabled={isRenewing || !renewDate}>
                {isRenewing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RotateCw className="w-4 h-4 mr-2" />}
                Confirmar Renovação
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AllUsersAdmin;
