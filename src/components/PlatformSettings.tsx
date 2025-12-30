import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Settings, Upload, Loader2, Trash2, ImageIcon } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAppSettings } from "@/hooks/useAppSettings";

const PlatformSettings = () => {
  const { settings, updateSetting, uploadLogo } = useAppSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [platformName, setPlatformName] = useState(settings.platform_name);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      setPlatformName(settings.platform_name);
    }
  };

  const handleSaveName = async () => {
    if (!platformName.trim()) {
      toast({
        title: "Nome inválido",
        description: "O nome da plataforma não pode ser vazio.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    const result = await updateSetting("platform_name", platformName.trim());
    
    if (result.success) {
      toast({ title: "Nome atualizado!" });
    } else {
      toast({
        title: "Erro ao atualizar",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const result = await uploadLogo(file);

    if (result.success) {
      toast({ title: "Logo atualizado!" });
    } else {
      toast({
        title: "Erro ao enviar logo",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsUploading(false);
  };

  const handleRemoveLogo = async () => {
    setIsSubmitting(true);
    const result = await updateSetting("platform_logo", null);
    
    if (result.success) {
      toast({ title: "Logo removido!" });
    } else {
      toast({
        title: "Erro ao remover",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-2">
          <Settings className="w-4 h-4" />
          Configurações de Logo
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Configurações da Plataforma</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Platform Name */}
          <div className="space-y-2">
            <Label htmlFor="platformName">Nome da Plataforma</Label>
            <div className="flex gap-2">
              <Input
                id="platformName"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                placeholder="Ex: MeuTube, MinhaTV..."
                disabled={isSubmitting}
                className="flex-1"
              />
              <Button 
                onClick={handleSaveName} 
                disabled={isSubmitting || platformName === settings.platform_name}
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Salvar"}
              </Button>
            </div>
          </div>

          {/* Platform Logo */}
          <div className="space-y-2">
            <Label>Logo da Plataforma</Label>
            <div className="p-4 bg-secondary/30 rounded-lg space-y-3">
              {settings.platform_logo ? (
                <div className="flex items-center gap-3">
                  <img 
                    src={settings.platform_logo} 
                    alt="Logo" 
                    className="h-12 max-w-[200px] object-contain rounded"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleRemoveLogo}
                    disabled={isSubmitting}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <ImageIcon className="w-8 h-8" />
                  <span className="text-sm">Nenhum logo definido</span>
                </div>
              )}

              <label htmlFor="logo-upload" className="block">
                <input
                  id="logo-upload"
                  type="file"
                  accept=".png,.jpg,.jpeg"
                  className="hidden"
                  onChange={handleLogoUpload}
                  disabled={isUploading}
                />
                <Button
                  type="button"
                  variant="outline"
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
                    {settings.platform_logo ? "Trocar Logo" : "Enviar Logo"}
                  </span>
                </Button>
              </label>

              <div className="text-xs text-muted-foreground space-y-1">
                <p><strong>Tamanho recomendado:</strong> 200x50 pixels (ou proporção similar)</p>
                <p><strong>Formatos aceitos:</strong> PNG ou JPEG</p>
                <p><strong>Tamanho máximo:</strong> 2MB</p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PlatformSettings;
