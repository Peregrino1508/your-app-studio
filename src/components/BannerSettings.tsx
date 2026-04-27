import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload, Loader2, Trash2, ImageIcon, ArrowUp, ArrowDown, Save } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAppSettings, type BannerEffect } from "@/hooks/useAppSettings";

const EFFECT_OPTIONS: { value: BannerEffect; label: string; description: string }[] = [
  { value: "fade", label: "Fade (Esmaecer)", description: "Transição suave de opacidade entre os banners." },
  { value: "slide", label: "Carrossel (Deslizar)", description: "Banners deslizam horizontalmente como em um carrossel." },
  { value: "zoom", label: "Zoom", description: "O próximo banner aparece ampliando até o tamanho normal." },
  { value: "kenburns", label: "Ken Burns (Rolagem suave)", description: "Movimento lento de zoom e panorâmica, estilo cinema." },
  { value: "flip", label: "Flip 3D", description: "Banner gira em 3D para revelar o próximo." },
];

const BannerSettings = () => {
  const {
    settings,
    addBannerFromFile,
    removeBannerAt,
    moveBanner,
    updateBannerInterval,
    updateBannerEffect,
  } = useAppSettings();

  const [isUploading, setIsUploading] = useState(false);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);
  const [intervalInput, setIntervalInput] = useState<string>(String(settings.banner_interval_seconds));
  const [savingInterval, setSavingInterval] = useState(false);

  useEffect(() => {
    setIntervalInput(String(settings.banner_interval_seconds));
  }, [settings.banner_interval_seconds]);

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const result = await addBannerFromFile(file);

    if (result.success) {
      toast({ title: "Banner adicionado!" });
    } else {
      toast({
        title: "Erro ao enviar banner",
        description: "error" in result ? result.error : undefined,
        variant: "destructive",
      });
    }
    setIsUploading(false);
    e.target.value = "";
  };

  const handleRemove = async (index: number) => {
    setRemovingIndex(index);
    const result = await removeBannerAt(index);
    if (result.success) toast({ title: "Banner removido!" });
    else toast({ title: "Erro ao remover", description: result.error, variant: "destructive" });
    setRemovingIndex(null);
  };

  const handleSaveInterval = async () => {
    const n = parseInt(intervalInput, 10);
    if (!Number.isFinite(n) || n < 1 || n > 120) {
      toast({
        title: "Valor inválido",
        description: "Use um número entre 1 e 120 segundos.",
        variant: "destructive",
      });
      return;
    }
    setSavingInterval(true);
    const r = await updateBannerInterval(n);
    if (r.success) toast({ title: "Tempo de exibição salvo!" });
    else toast({ title: "Erro", description: r.error, variant: "destructive" });
    setSavingInterval(false);
  };

  const handleEffectChange = async (value: string) => {
    const r = await updateBannerEffect(value as BannerEffect);
    if (r.success) toast({ title: "Efeito atualizado!" });
    else toast({ title: "Erro", description: r.error, variant: "destructive" });
  };

  const banners = settings.platform_banners;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground">Banners da Página Principal</h3>
        <p className="text-sm text-muted-foreground">
          Adicione vários banners — eles serão exibidos em rotação no topo da página inicial.
        </p>
      </div>

      {/* Banner list */}
      <div className="p-4 bg-secondary/30 rounded-lg space-y-4">
        {banners.length === 0 ? (
          <div className="w-full aspect-[2048/360] bg-muted rounded-2xl overflow-hidden border border-border flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <ImageIcon className="w-12 h-12" />
              <span className="text-sm">Nenhum banner adicionado</span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {banners.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="flex flex-col sm:flex-row gap-3 p-3 bg-background rounded-lg border border-border"
              >
                <div
                  className="w-full sm:w-64 shrink-0 aspect-[2048/360] sm:aspect-auto sm:h-20 bg-muted rounded-md overflow-hidden"
                >
                  <img src={url} alt={`Banner ${index + 1}`} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-sm">
                    <p className="font-medium text-foreground">Banner #{index + 1}</p>
                    <p className="text-xs text-muted-foreground">
                      Posição na rotação: {index + 1} de {banners.length}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => moveBanner(index, -1)}
                      disabled={index === 0}
                      title="Mover para cima"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => moveBanner(index, 1)}
                      disabled={index === banners.length - 1}
                      title="Mover para baixo"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => handleRemove(index)}
                      disabled={removingIndex === index}
                      title="Remover banner"
                    >
                      {removingIndex === index ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4 text-destructive" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div>
          <label htmlFor="banner-upload" className="block">
            <input
              id="banner-upload"
              type="file"
              accept=".png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={handleBannerUpload}
              disabled={isUploading}
            />
            <Button
              type="button"
              variant="default"
              className="w-full gap-2 cursor-pointer"
              disabled={isUploading}
              asChild
            >
              <span>
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                Adicionar novo banner
              </span>
            </Button>
          </label>
        </div>

        <div className="text-xs text-muted-foreground space-y-1">
          <p><strong>Tamanho recomendado:</strong> 2048 x 360 pixels</p>
          <p><strong>Proporção:</strong> ~5.7:1 (banner panorâmico com bordas arredondadas)</p>
          <p><strong>Formatos aceitos:</strong> PNG, JPEG ou WEBP — até 5MB cada</p>
        </div>
      </div>

      {/* Rotation settings */}
      <div className="p-4 bg-secondary/30 rounded-lg space-y-4">
        <h4 className="font-semibold text-foreground">Rotação dos Banners</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="banner-interval">Tempo de exibição de cada banner (segundos)</Label>
            <div className="flex gap-2">
              <Input
                id="banner-interval"
                type="number"
                min={1}
                max={120}
                value={intervalInput}
                onChange={(e) => setIntervalInput(e.target.value)}
                className="w-32"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveInterval}
                disabled={savingInterval}
                className="gap-2"
              >
                {savingInterval ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Salvar
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Entre 1 e 120 segundos.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="banner-effect">Efeito de transição</Label>
            <Select value={settings.banner_effect} onValueChange={handleEffectChange}>
              <SelectTrigger id="banner-effect">
                <SelectValue placeholder="Escolha um efeito" />
              </SelectTrigger>
              <SelectContent>
                {EFFECT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {EFFECT_OPTIONS.find((o) => o.value === settings.banner_effect)?.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BannerSettings;
