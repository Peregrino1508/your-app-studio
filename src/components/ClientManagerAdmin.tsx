import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2, Users, Settings } from "lucide-react";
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
  const { clients, deleteClient, isLoading } = useClients();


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
          Area Publica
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
          Nenhum cliente especial cadastrado.
        </p>
      )}
    </div>
  );
};

export default ClientManagerAdmin;
