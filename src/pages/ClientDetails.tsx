import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, User, Mail, Calendar, Lock, Globe, Loader2, Save, Video, Tv, Plus, X, Check, Search, Pencil, Eye, EyeOff, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { useChannels } from "@/hooks/useChannels";
import { useClientChannels } from "@/hooks/useClientChannels";

interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string;
  created_at: string;
  created_by: string | null;
  access_mode: 'both' | 'private_only' | 'public_only';
}

const ClientDetails = () => {
  const navigate = useNavigate();
  const { clientId } = useParams<{ clientId: string }>();
  const [searchParams] = useSearchParams();
  const fromClients = searchParams.get('from') === 'clients';
  const { user, isAdmin, isLoading: isAuthLoading } = useAuth();
  const { channels, isLoading: isChannelsLoading } = useChannels();
  const { clientChannels, isLoading: isClientChannelsLoading, addChannelToClient, removeChannelFromClient, isChannelAssigned } = useClientChannels(clientId || null);
  
  const [client, setClient] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingChannel, setIsAddingChannel] = useState<string | null>(null);
  const [accessMode, setAccessMode] = useState<'both' | 'private_only' | 'public_only'>('both');
  const [videoCount, setVideoCount] = useState(0);
  const [channelSearch, setChannelSearch] = useState("");
  
  // Edit client data
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  
  // Edit password
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    const fetchClient = async () => {
      if (!clientId) return;

      try {
        const { data, error } = await supabase
          .from("clients")
          .select("*")
          .eq("id", clientId)
          .maybeSingle();

        if (error) throw error;
        
        if (data) {
          setClient(data as Client);
          setAccessMode(data.access_mode as 'both' | 'private_only' | 'public_only');
        }

        // Fetch video count for this client
        const { count } = await supabase
          .from("videos")
          .select("*", { count: 'exact', head: true })
          .eq("client_id", clientId);
        
        setVideoCount(count || 0);
      } catch (error) {
        console.error("Error fetching client:", error);
        toast({
          title: "Erro ao carregar cliente",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchClient();
  }, [clientId]);

  const handleSaveAccessMode = async () => {
    if (!client) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("clients")
        .update({ access_mode: accessMode })
        .eq("id", client.id);

      if (error) throw error;

      setClient({ ...client, access_mode: accessMode });
      toast({ title: "Configurações salvas!" });
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddChannel = async (channelId: string) => {
    setIsAddingChannel(channelId);
    const result = await addChannelToClient(channelId);
    if (result.success) {
      toast({ title: "Canal adicionado!" });
    } else {
      toast({
        title: "Erro ao adicionar canal",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsAddingChannel(null);
  };

  const handleRemoveChannel = async (channelId: string) => {
    setIsAddingChannel(channelId);
    const result = await removeChannelFromClient(channelId);
    if (result.success) {
      toast({ title: "Canal removido!" });
    } else {
      toast({
        title: "Erro ao remover canal",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsAddingChannel(null);
  };

  const handleEditClient = async () => {
    if (!client || !editName.trim()) return;
    
    setIsSavingEdit(true);
    try {
      const { error } = await supabase
        .from("clients")
        .update({ name: editName.trim() })
        .eq("id", client.id);

      if (error) throw error;

      setClient({ ...client, name: editName.trim() });
      toast({ title: "Dados atualizados!" });
      setIsEditDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!client) return;
    
    if (newPassword.length < 6) {
      toast({
        title: "Senha inválida",
        description: "A senha deve ter pelo menos 6 caracteres",
        variant: "destructive",
      });
      return;
    }
    
    if (newPassword !== confirmPassword) {
      toast({
        title: "Senhas não conferem",
        description: "A senha e a confirmação devem ser iguais",
        variant: "destructive",
      });
      return;
    }
    
    setIsSavingPassword(true);
    try {
      const { data, error } = await supabase.functions.invoke('update-user-password', {
        body: { 
          userId: client.user_id,
          newPassword: newPassword,
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({ title: "Senha atualizada com sucesso!" });
      setIsPasswordDialogOpen(false);
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error("Error updating password:", error);
      toast({
        title: "Erro ao atualizar senha",
        description: error.message || "Ocorreu um erro ao atualizar a senha",
        variant: "destructive",
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <p className="text-lg font-medium text-foreground mb-4">Acesso restrito</p>
        <p className="text-sm text-muted-foreground mb-4">Apenas administradores podem acessar esta página.</p>
        <Button onClick={() => navigate("/")}>Voltar ao Início</Button>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <p className="text-lg font-medium text-foreground mb-4">Cliente não encontrado</p>
        <Button onClick={() => navigate("/")}>Voltar ao Início</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => fromClients ? navigate("/?manage=true") : navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Detalhes do Cliente</h1>
        </div>
      </header>

      <main className="px-4 py-6 max-w-2xl mx-auto space-y-6">
        {/* Client Info Card */}
        <div className="bg-card rounded-lg border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-foreground">
                  {client.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">{client.name}</h2>
                <p className="text-sm text-muted-foreground">Cliente Especial</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditName(client.name);
                setIsEditDialogOpen(true);
              }}
            >
              <Pencil className="w-4 h-4 mr-2" />
              Editar
            </Button>
          </div>

          <div className="grid gap-4 pt-4 border-t border-border">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Email de Acesso</p>
                <p className="text-sm font-medium text-foreground">{client.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Data de Cadastro</p>
                <p className="text-sm font-medium text-foreground">{formatDate(client.created_at)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Video className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Vídeos na Area Privada</p>
                <p className="text-sm font-medium text-foreground">{videoCount} vídeo{videoCount !== 1 ? 's' : ''}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">ID do Usuário</p>
                <p className="text-xs font-mono text-muted-foreground">{client.user_id}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Access Mode Settings */}
        <div className="bg-card rounded-lg border border-border p-6 space-y-4">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Configurações de Acesso
          </h3>
          
          <p className="text-sm text-muted-foreground">
            Defina quais áreas este cliente pode acessar:
          </p>

          <RadioGroup value={accessMode} onValueChange={(v) => setAccessMode(v as any)} className="space-y-3">
            <div className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors">
              <RadioGroupItem value="both" id="both" className="mt-0.5" />
              <Label htmlFor="both" className="flex-1 cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="w-4 h-4 text-primary" />
                  <Lock className="w-4 h-4 text-primary" />
                  <span className="font-medium">Ambas as Áreas</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  O cliente pode alternar entre sua área privada e a área pública.
                </p>
              </Label>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors">
              <RadioGroupItem value="private_only" id="private_only" className="mt-0.5" />
              <Label htmlFor="private_only" className="flex-1 cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <Lock className="w-4 h-4 text-orange-500" />
                  <span className="font-medium">Somente Area Privada</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  O cliente só pode acessar os vídeos exclusivos da sua área privada.
                </p>
              </Label>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors">
              <RadioGroupItem value="public_only" id="public_only" className="mt-0.5" />
              <Label htmlFor="public_only" className="flex-1 cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="w-4 h-4 text-blue-500" />
                  <span className="font-medium">Somente Area Publica</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  O cliente só pode acessar a área pública com todos os vídeos.
                </p>
              </Label>
            </div>
          </RadioGroup>

          <Button 
            onClick={handleSaveAccessMode} 
            disabled={isSaving || accessMode === client.access_mode}
            className="w-full"
          >
            {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Save className="w-4 h-4 mr-2" />
            Salvar Configurações
          </Button>
        </div>

        {/* Client Channels */}
        <div className="bg-card rounded-lg border border-border p-6 space-y-4">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Tv className="w-5 h-5" />
            Canais do Cliente
          </h3>
          
          <p className="text-sm text-muted-foreground">
            Selecione quais canais este cliente pode visualizar em sua área privada:
          </p>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar canais..."
              value={channelSearch}
              onChange={(e) => setChannelSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {isChannelsLoading || isClientChannelsLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : channels.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhum canal cadastrado. Crie canais primeiro no painel admin.
            </p>
          ) : (
            <div className="grid gap-2 max-h-[400px] overflow-y-auto">
              {channels
                .filter((channel) => 
                  channel.name.toLowerCase().includes(channelSearch.toLowerCase()) ||
                  (channel.description && channel.description.toLowerCase().includes(channelSearch.toLowerCase()))
                )
                .map((channel) => {
                const isAssigned = isChannelAssigned(channel.id);
                const isProcessing = isAddingChannel === channel.id;
                
                return (
                  <div
                    key={channel.id}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                      isAssigned 
                        ? "bg-primary/10 border-primary/30" 
                        : "border-border hover:bg-accent/50"
                    }`}
                  >
                    <div 
                      className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => navigate(`/channel/${channel.id}`)}
                    >
                      {channel.avatar_url ? (
                        <img 
                          src={channel.avatar_url} 
                          alt={channel.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                          <Tv className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-foreground">{channel.name}</p>
                        {channel.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {channel.description}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <Button
                      size="sm"
                      variant={isAssigned ? "destructive" : "default"}
                      onClick={() => isAssigned ? handleRemoveChannel(channel.id) : handleAddChannel(channel.id)}
                      disabled={isProcessing}
                      className="min-w-[100px]"
                    >
                      {isProcessing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isAssigned ? (
                        <>
                          <X className="w-4 h-4 mr-1" />
                          Remover
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 mr-1" />
                          Adicionar
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
              {channels.filter((channel) => 
                channel.name.toLowerCase().includes(channelSearch.toLowerCase()) ||
                (channel.description && channel.description.toLowerCase().includes(channelSearch.toLowerCase()))
              ).length === 0 && channelSearch && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum canal encontrado para "{channelSearch}"
                </p>
              )}
            </div>
          )}

          {clientChannels.length > 0 && (
            <div className="pt-3 border-t border-border">
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                {clientChannels.length} canal(is) atribuído(s) a este cliente
              </p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-card rounded-lg border border-border p-6 space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Ações Rápidas</h3>
          
          <div className="grid gap-2">
            <Button 
              variant="outline" 
              className="justify-start"
              onClick={() => navigate(`/?manage=true&client=${client.id}`)}
            >
              <Video className="w-4 h-4 mr-2" />
              Gerenciar Vídeos do Cliente
            </Button>
            <Button 
              variant="outline" 
              className="justify-start"
              onClick={() => {
                setNewPassword("");
                setConfirmPassword("");
                setIsPasswordDialogOpen(true);
              }}
            >
              <Key className="w-4 h-4 mr-2" />
              Alterar Senha do Cliente
            </Button>
          </div>
        </div>
      </main>

      {/* Edit Client Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Dados do Cliente</DialogTitle>
            <DialogDescription>
              Atualize as informações do cliente.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="editName">Nome</Label>
              <Input
                id="editName"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nome do cliente"
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                value={client.email}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground">
                O email não pode ser alterado.
              </p>
            </div>
            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleEditClient}
                disabled={isSavingEdit || !editName.trim() || editName === client.name}
              >
                {isSavingEdit && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Password Dialog */}
      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alterar Senha do Cliente</DialogTitle>
            <DialogDescription>
              Digite uma nova senha para o cliente {client.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nova Senha</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha"
              />
            </div>
            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsPasswordDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleUpdatePassword}
                disabled={isSavingPassword || !newPassword || !confirmPassword}
              >
                {isSavingPassword && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Atualizar Senha
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ClientDetails;
