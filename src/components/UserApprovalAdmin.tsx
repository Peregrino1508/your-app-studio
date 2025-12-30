import { useState } from "react";
import { UserCheck, UserX, Clock, Check, X, Loader2, RefreshCw } from "lucide-react";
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
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";

interface PendingUser {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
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

const UserApprovalAdmin = () => {
  const [open, setOpen] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: pendingUsers, isLoading, refetch } = useQuery({
    queryKey: ["pending-users"],
    queryFn: async () => {
      // Get all pending user statuses
      const { data: statuses, error } = await supabase
        .from("user_status")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get profiles for these users
      const userIds = statuses?.map(s => s.user_id) || [];
      
      if (userIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name, phone, address, cep, neighborhood, state")
        .in("user_id", userIds);

      // Map profiles to statuses
      const usersWithProfiles: PendingUser[] = (statuses || []).map(status => {
        const profile = profiles?.find(p => p.user_id === status.user_id);
        return {
          ...status,
          profile: profile || null,
        };
      });

      return usersWithProfiles;
    },
    // Always fetch to show pending count in badge
    refetchOnMount: true,
    staleTime: 30000, // Refetch every 30 seconds
  });

  const handleApprove = async (statusId: string, userId: string) => {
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

  const pendingCount = pendingUsers?.length || 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start gap-3 relative"
        >
          <UserCheck className="w-5 h-5" />
          <span>Aprovar Usuários</span>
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
            <Clock className="w-5 h-5" />
            Usuários Aguardando Aprovação
          </DialogTitle>
          <DialogDescription>
            Aprove ou rejeite os usuários que se cadastraram na plataforma.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-end">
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

        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : pendingUsers && pendingUsers.length > 0 ? (
            pendingUsers.map((pendingUser) => (
              <div
                key={pendingUser.id}
                className="p-4 bg-secondary rounded-lg space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="font-medium">
                      {pendingUser.profile
                        ? `${pendingUser.profile.first_name} ${pendingUser.profile.last_name}`
                        : "Usuário"}
                    </p>
                    {pendingUser.profile?.phone && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Tel:</span> {pendingUser.profile.phone}
                      </p>
                    )}
                    {pendingUser.profile?.address && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">End:</span> {pendingUser.profile.address}
                      </p>
                    )}
                    {(pendingUser.profile?.cep || pendingUser.profile?.neighborhood || pendingUser.profile?.state) && (
                      <p className="text-sm text-muted-foreground">
                        {pendingUser.profile?.cep && <><span className="font-medium">CEP:</span> {pendingUser.profile.cep} </>}
                        {pendingUser.profile?.neighborhood && <><span className="font-medium">Bairro:</span> {pendingUser.profile.neighborhood} </>}
                        {pendingUser.profile?.state && <><span className="font-medium">UF:</span> {pendingUser.profile.state}</>}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Cadastrado em {new Date(pendingUser.created_at).toLocaleDateString('pt-BR')} às {new Date(pendingUser.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => handleReject(pendingUser.id)}
                      disabled={processingId === pendingUser.id}
                    >
                      {processingId === pendingUser.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <X className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleApprove(pendingUser.id, pendingUser.user_id)}
                      disabled={processingId === pendingUser.id}
                    >
                      {processingId === pendingUser.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <UserCheck className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Nenhum usuário aguardando aprovação</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserApprovalAdmin;
