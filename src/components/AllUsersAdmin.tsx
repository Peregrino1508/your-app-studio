import { useState, useMemo } from "react";
import { Users, Clock, Check, X, Loader2, RefreshCw, UserCheck, UserX, ChevronDown, Trash2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";

interface UserWithDetails {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
  approved_at: string | null;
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
}

const AllUsersAdmin = () => {
  const [open, setOpen] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserWithDetails | null>(null);
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: allUsers, isLoading, refetch } = useQuery({
    queryKey: ["all-users-admin"],
    queryFn: async () => {
      // Get all user statuses
      const { data: statuses, error } = await supabase
        .from("user_status")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get profiles for these users
      const userIds = statuses?.map(s => s.user_id) || [];
      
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

      // Map profiles to statuses
      const usersWithProfiles: UserWithDetails[] = (statuses || []).map(status => {
        const profile = profiles?.find(p => p.user_id === status.user_id);
        return {
          ...status,
          profile: profile || null,
          email: emailMap.get(status.user_id) || null,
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

  const renderUserCard = (userItem: UserWithDetails, showActions: boolean = false) => (
    <Collapsible
      key={userItem.id}
      open={expandedUsers.has(userItem.id)}
      onOpenChange={() => toggleUserExpanded(userItem.id)}
    >
      <div className="p-3 bg-secondary rounded-lg">
        <div className="flex items-center justify-between">
          <CollapsibleTrigger asChild>
            <button className="flex-1 text-left flex items-center gap-2">
              <ChevronDown className={`w-4 h-4 transition-transform ${expandedUsers.has(userItem.id) ? 'rotate-180' : ''}`} />
              <span className="font-medium">
                {userItem.profile
                  ? `${userItem.profile.first_name} ${userItem.profile.last_name}`
                  : "Usuário"}
              </span>
              <Badge variant={userItem.status === 'approved' ? 'default' : userItem.status === 'pending' ? 'secondary' : 'destructive'} className="text-xs">
                {userItem.status === 'approved' ? 'Aprovado' : userItem.status === 'pending' ? 'Pendente' : 'Rejeitado'}
              </Badge>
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
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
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
    </>
  );
};

export default AllUsersAdmin;
