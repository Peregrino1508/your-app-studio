import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Loader2, Users, Eye, EyeOff, UserPlus, Settings } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useClients, Client } from "@/hooks/useClients";
import { Video } from "@/types/video";

interface ClientManagerAdminProps {
  videos: Video[];
  onSelectClient: (clientId: string | null) => void;
  selectedClientId: string | null;
}

const ClientManagerAdmin = ({ videos, onSelectClient, selectedClientId }: ClientManagerAdminProps) => {
  const navigate = useNavigate();
  const { clients, createClient, deleteClient, isLoading } = useClients();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
    });
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.email.trim() || !formData.password.trim()) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos",
        variant: "destructive",
      });
      return;
    }

    if (formData.password.length < 6) {
      toast({
        title: "Senha inválida",
        description: "A senha deve ter pelo menos 6 caracteres",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    const result = await createClient(formData.name, formData.email, formData.password);
    
    if (result.success) {
      toast({ 
        title: "Cliente criado com sucesso!",
        description: `O cliente ${formData.name} foi criado e pode acessar sua área privada.`,
      });
      resetForm();
      setIsOpen(false);
    } else {
      toast({
        title: "Erro ao criar cliente",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleDeleteClient = async (client: Client) => {
    if (!confirm(`Deseja remover o cliente "${client.name}"? Os vídeos associados a ele não serão excluídos, mas ficarão sem associação.`)) {
      return;
    }

    const result = await deleteClient(client.id);
    if (result.success) {
      toast({ title: "Cliente removido!" });
      if (selectedClientId === client.id) {
        onSelectClient(null);
      }
    } else {
      toast({
        title: "Erro ao remover cliente",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const getClientVideoCount = (clientId: string) => {
    return videos.filter((v: any) => v.clientId === clientId).length;
  };

  return (
    <div className="p-4 bg-card rounded-lg border border-border mb-4 space-y-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-md font-semibold text-foreground flex items-center gap-2">
          <Users className="w-4 h-4" />
          Clientes Especiais
        </h3>
        <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" variant="default" className="gap-2 bg-primary">
              <UserPlus className="w-4 h-4" />
              Cadastrar Cliente
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
                <p>
                  Ao cadastrar um cliente especial, ele terá acesso a uma área privada 
                  onde você poderá postar vídeos exclusivos para ele.
                </p>
              </div>
              <div>
                <Label htmlFor="clientName">Nome do Cliente *</Label>
                <Input
                  id="clientName"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: João Silva"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="clientEmail">Email de Acesso *</Label>
                <Input
                  id="clientEmail"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="cliente@exemplo.com"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="clientPassword">Senha de Acesso *</Label>
                <div className="relative">
                  <Input
                    id="clientPassword"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Mínimo 6 caracteres"
                    required
                    disabled={isSubmitting}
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
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Cadastrar Cliente
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <p className="text-sm text-muted-foreground">
        Selecione um cliente para gerenciar os vídeos da área privada dele:
      </p>

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={selectedClientId === null ? "default" : "outline"}
          onClick={() => onSelectClient(null)}
        >
          Área Pública
        </Button>
        {clients.map((client) => (
          <div key={client.id} className="flex items-center gap-1">
            <Button
              size="sm"
              variant={selectedClientId === client.id ? "default" : "outline"}
              onClick={() => onSelectClient(client.id)}
              className="gap-2"
            >
              {client.name}
              <span className="text-xs opacity-75">({getClientVideoCount(client.id)})</span>
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8" 
              onClick={() => navigate(`/client/${client.id}?from=clients`)}
              title="Configurações do cliente"
            >
              <Settings className="w-3 h-3 text-muted-foreground" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8" 
              onClick={() => handleDeleteClient(client)}
            >
              <Trash2 className="w-3 h-3 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {!isLoading && clients.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-2">
          Nenhum cliente cadastrado. Clique em "Cadastrar Cliente" para criar uma área privada.
        </p>
      )}
    </div>
  );
};

export default ClientManagerAdmin;
