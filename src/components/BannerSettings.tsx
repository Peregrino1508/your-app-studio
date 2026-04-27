import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Loader2, Trash2, ImageIcon } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAppSettings } from "@/hooks/useAppSettings";

const BannerSettings = () => {
  const { settings, updateSetting, uploadBanner } = useAppSettings();
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const result = await uploadBanner(file);

    if (result.success) {
      toast({ title: "Banner atualizado!" });
    } else {
      toast({
        title: "Erro ao enviar banner",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsUploading(false);
    // reset input so same file can be re-selected
    e.target.value = "";
  };

  const handleRemoveBanner = async () => {
    setIsRemoving(true);
    const result = await updateSetting("platform_banner", null);

    if (result.success) {
      toast({ title: "Banner removido!" });
    } else {
      toast({
        title: "Erro ao remover",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsRemoving(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-foreground">Banner da Página Principal</h3>
        <p className="text-sm text-muted-foreground">
          Adicione um banner que aparecerá no topo da página principal, logo abaixo do cabeçalho.
        </p>
      </div>

      <div className="p-4 bg-secondary/30 rounded-lg space-y-4">
        {/* Preview */}
        <div className="w-full aspect-[2048/360] bg-muted rounded-2xl overflow-hidden border border-border flex items-center justify-center">
          {settings.platform_banner ? (
            <img
              src={settings.platform_banner}
              alt="Banner da plataforma"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <ImageIcon className="w-12 h-12" />
              <span className="text-sm">Nenhum banner definido</span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <label htmlFor="banner-upload" className="flex-1">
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
                {settings.platform_banner ? "Trocar Banner" : "Enviar Banner"}
              </span>
            </Button>
          </label>

          {settings.platform_banner && (
            <Button
              variant="outline"
              onClick={handleRemoveBanner}
              disabled={isRemoving}
              className="gap-2"
            >
              {isRemoving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 text-destructive" />
              )}
              Remover
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground space-y-1">
          <p><strong>Tamanho recomendado (padrão YouTube canal):</strong> 2048 x 330 pixels</p>
          <p><strong>Proporção:</strong> 6.2:1 (banner panorâmico com bordas arredondadas)</p>
          <p><strong>Formatos aceitos:</strong> PNG, JPEG ou WEBP</p>
          <p><strong>Tamanho máximo:</strong> 5MB</p>
        </div>
      </div>
    </div>
  );
};

export default BannerSettings;
