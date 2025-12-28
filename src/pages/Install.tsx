import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Download, Smartphone, Check, Share } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Install = () => {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    // Check if iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(isIOSDevice);

    // Listen for the beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Listen for app installed event
    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-8">
        {/* App Icon */}
        <div className="flex justify-center">
          <div className="w-24 h-24 bg-primary rounded-3xl flex items-center justify-center shadow-lg">
            <span className="text-4xl font-bold text-primary-foreground">▶</span>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">R6TubePlayer</h1>
          <p className="text-muted-foreground">
            Instale o app para uma experiência melhor
          </p>
        </div>

        {/* Features */}
        <div className="space-y-4 text-left bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">Acesso rápido</p>
              <p className="text-sm text-muted-foreground">Abra direto da tela inicial</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
              <Download className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">Funciona offline</p>
              <p className="text-sm text-muted-foreground">Acesse mesmo sem internet</p>
            </div>
          </div>
        </div>

        {/* Install Button / Instructions */}
        {isInstalled ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-green-500">
              <Check className="w-6 h-6" />
              <span className="font-medium">App já instalado!</span>
            </div>
            <Button onClick={() => navigate("/")} className="w-full">
              Abrir App
            </Button>
          </div>
        ) : isIOS ? (
          <div className="space-y-4">
            <div className="bg-secondary rounded-xl p-4 text-left">
              <p className="font-medium text-foreground mb-2">Para instalar no iPhone/iPad:</p>
              <ol className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-start gap-2">
                  <span className="font-bold">1.</span>
                  <span>Toque no botão <Share className="w-4 h-4 inline" /> Compartilhar</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold">2.</span>
                  <span>Role e toque em "Adicionar à Tela de Início"</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold">3.</span>
                  <span>Toque em "Adicionar"</span>
                </li>
              </ol>
            </div>
          </div>
        ) : deferredPrompt ? (
          <Button onClick={handleInstallClick} size="lg" className="w-full gap-2">
            <Download className="w-5 h-5" />
            Instalar App
          </Button>
        ) : (
          <div className="space-y-4">
            <div className="bg-secondary rounded-xl p-4 text-left">
              <p className="font-medium text-foreground mb-2">Para instalar:</p>
              <ol className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-start gap-2">
                  <span className="font-bold">1.</span>
                  <span>Abra o menu do navegador (⋮)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold">2.</span>
                  <span>Toque em "Instalar app" ou "Adicionar à tela inicial"</span>
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* Back button */}
        <Button variant="ghost" onClick={() => navigate("/")} className="text-muted-foreground">
          Voltar para o app
        </Button>
      </div>
    </div>
  );
};

export default Install;