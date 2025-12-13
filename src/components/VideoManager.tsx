import { useState } from "react";
import { Video } from "@/types/video";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Edit2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface VideoManagerProps {
  videos: Video[];
  onAddVideo: (video: Video) => void;
  onUpdateVideo: (video: Video) => void;
  onDeleteVideo: (id: string) => void;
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

const VideoManager = ({ videos, onAddVideo, onUpdateVideo, onDeleteVideo }: VideoManagerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    driveUrl: "",
    channelName: "",
    channelAvatar: "",
    duration: "",
  });

  const resetForm = () => {
    setFormData({
      title: "",
      driveUrl: "",
      channelName: "",
      channelAvatar: "",
      duration: "",
    });
    setEditingVideo(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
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

    const videoData: Video = {
      id: editingVideo?.id || crypto.randomUUID(),
      title: formData.title,
      thumbnail: `https://drive.google.com/thumbnail?id=${driveId}&sz=w640`,
      channelName: formData.channelName || "Meu Canal",
      channelAvatar: formData.channelAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
      views: editingVideo?.views || "0 visualizações",
      uploadedAt: editingVideo?.uploadedAt || "Agora",
      duration: formData.duration || "0:00",
      videoUrl: `https://drive.google.com/file/d/${driveId}/preview`,
    };

    if (editingVideo) {
      onUpdateVideo(videoData);
      toast({ title: "Vídeo atualizado!" });
    } else {
      onAddVideo(videoData);
      toast({ title: "Vídeo adicionado!" });
    }

    resetForm();
    setIsOpen(false);
  };

  const handleEdit = (video: Video) => {
    const driveId = video.videoUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1] || "";
    setFormData({
      title: video.title,
      driveUrl: driveId,
      channelName: video.channelName,
      channelAvatar: video.channelAvatar,
      duration: video.duration,
    });
    setEditingVideo(video);
    setIsOpen(true);
  };

  const handleDelete = (id: string) => {
    onDeleteVideo(id);
    toast({ title: "Vídeo removido!" });
  };

  return (
    <div className="p-4 bg-card rounded-lg border border-border mb-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">Gerenciar Vídeos</h2>
        <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Vídeo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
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
                />
                <p className="text-xs text-muted-foreground mt-1">
                  O vídeo precisa estar com compartilhamento público
                </p>
              </div>
              <div>
                <Label htmlFor="duration">Duração</Label>
                <Input
                  id="duration"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="Ex: 10:30"
                />
              </div>
              <div>
                <Label htmlFor="channelName">Nome do Canal</Label>
                <Input
                  id="channelName"
                  value={formData.channelName}
                  onChange={(e) => setFormData({ ...formData, channelName: e.target.value })}
                  placeholder="Ex: Meu Canal"
                />
              </div>
              <div>
                <Label htmlFor="channelAvatar">URL do Avatar do Canal</Label>
                <Input
                  id="channelAvatar"
                  value={formData.channelAvatar}
                  onChange={(e) => setFormData({ ...formData, channelAvatar: e.target.value })}
                  placeholder="URL de uma imagem"
                />
              </div>
              <Button type="submit" className="w-full">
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
              <span className="text-sm text-foreground truncate flex-1">{video.title}</span>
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
    </div>
  );
};

export default VideoManager;
