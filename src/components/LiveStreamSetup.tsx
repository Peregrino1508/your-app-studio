import { useState, useEffect } from "react";
import { Radio, Copy, ExternalLink, Eye, EyeOff } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface LiveStreamSetupProps {
  onClose?: () => void;
}

interface LiveStream {
  id: string;
  title: string;
  youtube_video_id: string;
  visibility: string;
  is_live: boolean;
  created_by: string | null;
}

const LiveStreamSetup = ({ onClose }: LiveStreamSetupProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [visibility, setVisibility] = useState<"public" | "private" | "both">("private");
  const [youtubeVideoId, setYoutubeVideoId] = useState("");
  const [youtubeInput, setYoutubeInput] = useState("");
  const [streamTitle, setStreamTitle] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamId, setCurrentStreamId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  // Check for existing active stream on mount
  useEffect(() => {
    const checkActiveStream = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("live_streams" as any)
        .select("*")
        .eq("is_live", true)
        .eq("created_by", user.id)
        .maybeSingle();

      if (!error && data) {
        const stream = data as unknown as LiveStream;
        setCurrentStreamId(stream.id);
        setStreamTitle(stream.title);
        setYoutubeVideoId(stream.youtube_video_id);
        setYoutubeInput(stream.youtube_video_id);
        setVisibility(stream.visibility as "public" | "private");
        setIsStreaming(true);
      }
    };

    if (isOpen) {
      checkActiveStream();
    }
  }, [isOpen, user]);

  // Extrai o ID do vídeo de diferentes formatos de URL do YouTube
  const extractYoutubeVideoId = (input: string): string => {
    if (!input) return "";
    
    // Se já for apenas o ID (11 caracteres alfanuméricos)
    if (/^[a-zA-Z0-9_-]{11}$/.test(input.trim())) {
      return input.trim();
    }

    try {
      const url = new URL(input);
      
      // Formato: youtube.com/watch?v=VIDEO_ID
      if (url.searchParams.has("v")) {
        return url.searchParams.get("v") || "";
      }
      
      // Formato: youtube.com/live/VIDEO_ID
      if (url.pathname.startsWith("/live/")) {
        return url.pathname.split("/live/")[1]?.split("?")[0] || "";
      }
      
      // Formato: youtu.be/VIDEO_ID
      if (url.hostname === "youtu.be") {
        return url.pathname.slice(1).split("?")[0] || "";
      }
      
      // Formato: youtube.com/embed/VIDEO_ID
      if (url.pathname.startsWith("/embed/")) {
        return url.pathname.split("/embed/")[1]?.split("?")[0] || "";
      }
    } catch {
      // Se não for uma URL válida, retorna o input como está
      return input.trim();
    }

    return input.trim();
  };

  const handleYoutubeInputChange = (value: string) => {
    setYoutubeInput(value);
    const extractedId = extractYoutubeVideoId(value);
    setYoutubeVideoId(extractedId);
  };

  const handleStartStream = async () => {
    if (!youtubeVideoId.trim()) {
      toast({
        title: "ID do vídeo necessário",
        description: "Por favor, insira o ID do vídeo do YouTube Live.",
        variant: "destructive",
      });
      return;
    }

    if (!streamTitle.trim()) {
      toast({
        title: "Título necessário",
        description: "Por favor, insira um título para a transmissão.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from("live_streams" as any)
        .insert({
          title: streamTitle.trim(),
          youtube_video_id: youtubeVideoId.trim(),
          visibility,
          is_live: true,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      const stream = data as unknown as LiveStream;
      setCurrentStreamId(stream.id);
      setIsStreaming(true);
      toast({
        title: "Transmissão iniciada!",
        description: `Sua live "${streamTitle}" está ${visibility === "public" ? "pública" : "privada"}.`,
      });
    } catch (error: any) {
      console.error("Error starting stream:", error);
      toast({
        title: "Erro ao iniciar transmissão",
        description: error.message || "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStopStream = async () => {
    if (!currentStreamId) return;

    setIsLoading(true);

    try {
      // Delete the stream completely instead of just marking as not live
      const { error } = await supabase
        .from("live_streams" as any)
        .delete()
        .eq("id", currentStreamId);

      if (error) throw error;

      setIsStreaming(false);
      setCurrentStreamId(null);
      setStreamTitle("");
      setYoutubeVideoId("");
      setYoutubeInput("");
      
      toast({
        title: "Transmissão encerrada",
        description: "Sua live foi finalizada e removida.",
      });
      setIsOpen(false);
      onClose?.();
    } catch (error: any) {
      console.error("Error stopping stream:", error);
      toast({
        title: "Erro ao encerrar transmissão",
        description: error.message || "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: `${label} copiado para a área de transferência.`,
    });
  };

  const embedUrl = youtubeVideoId
    ? `https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1`
    : "";

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full h-auto py-4 flex items-center gap-4 justify-start"
        >
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <Radio className="w-6 h-6 text-destructive" />
          </div>
          <div className="text-left">
            <p className="font-medium">Transmissão ao Vivo</p>
            <p className="text-sm text-muted-foreground">
              Iniciar live via YouTube + OBS Studio
            </p>
          </div>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-destructive" />
            Configurar Transmissão ao Vivo
          </DialogTitle>
          <DialogDescription>
            Configure sua transmissão usando YouTube Live e OBS Studio
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Instruções OBS */}
          <div className="p-4 bg-muted rounded-lg space-y-3">
            <h3 className="font-semibold text-sm">Como configurar no OBS Studio:</h3>
            <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
              <li>Abra o OBS Studio e vá em Configurações → Transmissão</li>
              <li>Selecione "YouTube - RTMPS" como serviço</li>
              <li>
                Acesse{" "}
                <a
                  href="https://studio.youtube.com/channel/UC/livestreaming"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline inline-flex items-center gap-1"
                >
                  YouTube Studio <ExternalLink className="w-3 h-3" />
                </a>{" "}
                para obter sua chave de transmissão
              </li>
              <li>Cole a chave no OBS e inicie a transmissão</li>
              <li>Copie o ID do vídeo do YouTube Live e cole abaixo</li>
            </ol>
          </div>

          {/* Título da Live */}
          <div className="space-y-2">
            <Label htmlFor="streamTitle">Título da Transmissão</Label>
            <Input
              id="streamTitle"
              placeholder="Ex: Live de Jogos - Episódio 1"
              value={streamTitle}
              onChange={(e) => setStreamTitle(e.target.value)}
              disabled={isStreaming || isLoading}
            />
          </div>

          {/* ID do Vídeo YouTube */}
          <div className="space-y-2">
            <Label htmlFor="youtubeVideoId">ID do Vídeo YouTube Live</Label>
            <div className="flex gap-2">
              <Input
                id="youtubeVideoId"
                placeholder="Cole a URL ou ID do YouTube (ex: https://youtube.com/live/xxx ou dQw4w9WgXcQ)"
                value={youtubeInput}
                onChange={(e) => handleYoutubeInputChange(e.target.value)}
                disabled={isStreaming || isLoading}
              />
              {youtubeVideoId && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => copyToClipboard(youtubeVideoId, "ID do vídeo")}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              )}
            </div>
            {youtubeVideoId && youtubeInput !== youtubeVideoId && (
              <p className="text-xs text-green-500">
                ID extraído: <strong>{youtubeVideoId}</strong>
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Você pode colar a URL completa do YouTube Live (ex: youtube.com/live/xxx) ou apenas o ID do vídeo
            </p>
          </div>

          {/* Visibilidade */}
          <div className="space-y-3">
            <Label>Visibilidade da Transmissão</Label>
            <RadioGroup
              value={visibility}
              onValueChange={(v) => setVisibility(v as "public" | "private" | "both")}
              disabled={isStreaming || isLoading}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="public" id="public" />
                <Label htmlFor="public" className="flex items-center gap-2 cursor-pointer">
                  <Eye className="w-4 h-4" />
                  Área Pública (usuários da área pública)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="private" id="private" />
                <Label htmlFor="private" className="flex items-center gap-2 cursor-pointer">
                  <EyeOff className="w-4 h-4" />
                  Área Privada (usuários da área privada)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="both" id="both" />
                <Label htmlFor="both" className="flex items-center gap-2 cursor-pointer">
                  <Eye className="w-4 h-4" />
                  <EyeOff className="w-4 h-4" />
                  Ambas Áreas (público e privado)
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Preview do Embed */}
          {youtubeVideoId && (
            <div className="space-y-2">
              <Label>Preview do Player</Label>
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                <iframe
                  src={embedUrl}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title="YouTube Live Preview"
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Este player será exibido na área {visibility === "public" ? "pública" : visibility === "private" ? "privada" : "pública e privada"} do app
              </p>
            </div>
          )}

          {/* Botões de Ação */}
          <div className="flex gap-3 pt-4">
            {!isStreaming ? (
              <>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsOpen(false)}
                  disabled={isLoading}
                >
                  Cancelar
                </Button>
                <Button
                  className="flex-1 bg-destructive hover:bg-destructive/90"
                  onClick={handleStartStream}
                  disabled={isLoading}
                >
                  <Radio className="w-4 h-4 mr-2" />
                  {isLoading ? "Iniciando..." : "Iniciar Transmissão"}
                </Button>
              </>
            ) : (
              <Button
                variant="destructive"
                className="w-full"
                onClick={handleStopStream}
                disabled={isLoading}
              >
                {isLoading ? "Encerrando..." : "Encerrar Transmissão"}
              </Button>
            )}
          </div>

          {isStreaming && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
                <span className="text-sm font-medium text-destructive">
                  Transmissão ao vivo - {visibility === "public" ? "Pública" : "Privada"}
                </span>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LiveStreamSetup;
