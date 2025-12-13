import { useState } from "react";
import { Video } from "@/types/video";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Edit2, Loader2, Tv } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useChannels, Channel } from "@/hooks/useChannels";

interface VideoManagerProps {
  videos: Video[];
  onAddVideo: (video: Omit<Video, "id">) => Promise<{ success: boolean; error?: string }>;
  onUpdateVideo: (video: Video) => Promise<{ success: boolean; error?: string }>;
  onDeleteVideo: (id: string) => Promise<{ success: boolean; error?: string }>;
}

const extractGoogleDriveId = (url: string): string | null => {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /id=([a-zA-Z0-9_-]+)/,
    /^([a-zA-Z0-9_-]+)$/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const VideoManagerAdmin = ({ videos, onAddVideo, onUpdateVideo, onDeleteVideo }: VideoManagerProps) => {
  const { channels, addChannel, deleteChannel } = useChannels();
  const [isOpen, setIsOpen] = useState(false);
  const [isChannelOpen, setIsChannelOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    driveUrl: "",
    channelName: "",
    channelAvatar: "",
    duration: "",
    channelId: "",
  });
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelAvatar, setNewChannelAvatar] = useState("");

  const resetForm = () => {
    setFormData({
      title: "",
      driveUrl: "",
      channelName: "",
      channelAvatar: "",
      duration: "",
      channelId: "",
    });
    setEditingVideo(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const driveId = extractGoogleDriveId(formData.driveUrl);
    if (!driveId) {
      toast({
        title: "URL inválida",
        description: "Por favor, insira um link válido do Google Drive",
        variant: "destructive",
      });
      return;
    }

    const selectedChannel = channels.find(c => c.id === formData.channelId);

    setIsSubmitting(true);

    const videoData = {
      title: formData.title,
      thumbnail: `https://drive.google.com/thumbnail?id=${driveId}&sz=w640`,
      channelName: selectedChannel?.name || formData.channelName || "Meu Canal",
      channelAvatar: selectedChannel?.avatar_url || formData.channelAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
      views: editingVideo?.views || "0 visualizações",
      uploadedAt: editingVideo?.uploadedAt || "Agora",
      duration: formData.duration || "0:00",
      videoUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      channelId: formData.channelId || undefined,
    };

    try {
      if (editingVideo) {
        const result = await onUpdateVideo({ ...videoData, id: editingVideo.id });
        if (result.success) {
          toast({ title: "Vídeo atualizado!" });
          resetForm();
          setIsOpen(false);
        } else {
          throw new Error(result.error);
        }
      } else {
        const result = await onAddVideo(videoData);
        if (result.success) {
          toast({ title: "Vídeo adicionado!" });
          resetForm();
          setIsOpen(false);
        } else {
          throw new Error(result.error);
        }
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Ocorreu um erro. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (video: Video) => {
    const driveId = video.videoUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1] || "";
    setFormData({
      title: video.title,
      driveUrl: driveId,
      channelName: video.channelName,
      channelAvatar: video.channelAvatar,
      duration: video.duration,
      channelId: video.channelId || "",
    });
    setEditingVideo(video);
    setIsOpen(true);
  };

  const handleDelete = async (id: string) => {
    const result = await onDeleteVideo(id);
    if (result.success) {
      toast({ title: "Vídeo removido!" });
    } else {
      toast({
        title: "Erro ao remover",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;

    setIsSubmitting(true);
    const result = await addChannel({
      name: newChannelName.trim(),
      avatar_url: newChannelAvatar.trim() || undefined,
    });

    if (result.success) {
      toast({ title: "Canal criado!" });
      setNewChannelName("");
      setNewChannelAvatar("");
      setIsChannelOpen(false);
    } else {
      toast({
        title: "Erro ao criar canal",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleDeleteChannel = async (channelId: string) => {
    const result = await deleteChannel(channelId);
    if (result.success) {
      toast({ title: "Canal removido!" });
    } else {
      toast({
        title: "Erro ao remover canal",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-4 bg-card rounded-lg border border-border mb-4 space-y-4">
      {/* Channel Management */}
      <div className="pb-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-md font-semibold text-foreground flex items-center gap-2">
            <Tv className="w-4 h-4" />
            Canais
          </h3>
          <Dialog open={isChannelOpen} onOpenChange={setIsChannelOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="gap-2">
                <Plus className="w-4 h-4" />
                Novo Canal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Criar Novo Canal</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddChannel} className="space-y-4">
                <div>
                  <Label htmlFor="channelName">Nome do Canal *</Label>
                  <Input
                    id="channelName"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    placeholder="Ex: Novelas, Filmes, Séries..."
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <Label htmlFor="channelAvatar">URL do Avatar</Label>
                  <Input
                    id="channelAvatar"
                    value={newChannelAvatar}
                    onChange={(e) => setNewChannelAvatar(e.target.value)}
                    placeholder="URL de uma imagem para o canal"
                    disabled={isSubmitting}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Criar Canal
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        
        {channels.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {channels.map((channel) => (
              <div key={channel.id} className="flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-full">
                {channel.avatar_url && (
                  <img src={channel.avatar_url} alt={channel.name} className="w-5 h-5 rounded-full object-cover" />
                )}
                <span className="text-sm text-foreground">{channel.name}</span>
                <span className="text-xs text-muted-foreground">({channel.subscriber_count})</span>
                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleDeleteChannel(channel.id)}>
                  <Trash2 className="w-3 h-3 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum canal criado. Crie um canal para organizar seus vídeos.</p>
        )}
      </div>

      {/* Video Management */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">Gerenciar Vídeos (Admin)</h2>
        <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Vídeo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingVideo ? "Editar Vídeo" : "Adicionar Vídeo"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Título do Vídeo *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Meu primeiro vídeo"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="driveUrl">Link do Google Drive *</Label>
                <Input
                  id="driveUrl"
                  value={formData.driveUrl}
                  onChange={(e) => setFormData({ ...formData, driveUrl: e.target.value })}
                  placeholder="Cole o link do Google Drive ou ID do arquivo"
                  required
                  disabled={isSubmitting}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  O vídeo precisa estar com compartilhamento público
                </p>
              </div>
              <div>
                <Label htmlFor="channelSelect">Canal *</Label>
                <Select
                  value={formData.channelId}
                  onValueChange={(value) => setFormData({ ...formData, channelId: value })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um canal" />
                  </SelectTrigger>
                  <SelectContent>
                    {channels.map((channel) => (
                      <SelectItem key={channel.id} value={channel.id}>
                        {channel.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Crie um canal primeiro se não houver opções
                </p>
              </div>
              <div>
                <Label htmlFor="duration">Duração</Label>
                <Input
                  id="duration"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="Ex: 10:30"
                  disabled={isSubmitting}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting || !formData.channelId}>
                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editingVideo ? "Salvar Alterações" : "Adicionar Vídeo"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {videos.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {videos.map((video) => (
            <div key={video.id} className="flex items-center justify-between p-2 bg-secondary/50 rounded-lg">
              <div className="flex-1 min-w-0">
                <span className="text-sm text-foreground truncate block">{video.title}</span>
                <span className="text-xs text-muted-foreground">{video.channelName}</span>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => handleEdit(video)}>
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(video.id)}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {videos.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">
          Nenhum vídeo cadastrado. Clique em "Adicionar Vídeo" para começar.
        </p>
      )}
    </div>
  );
};

export default VideoManagerAdmin;