import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Video, Film, Tv } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const Create = () => {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const handleCreateOption = (option: string) => {
    if (!user) {
      toast({
        title: "Login necessário",
        description: "Você precisa fazer login para criar conteúdo.",
      });
      navigate("/auth");
      return;
    }

    if (!isAdmin) {
      toast({
        title: "Permissão negada",
        description: "Apenas administradores podem criar conteúdo.",
        variant: "destructive",
      });
      return;
    }

    // For now, redirect to home with admin panel open
    toast({
      title: "Criar " + option,
      description: "Use o painel de administrador na página inicial.",
    });
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Criar</h1>
        </div>
      </header>

      <main className="px-4 py-6">
        <div className="max-w-md mx-auto space-y-4">
          <p className="text-sm text-muted-foreground text-center mb-6">
            O que você deseja criar?
          </p>

          <Button
            variant="outline"
            className="w-full h-auto py-4 flex items-center gap-4 justify-start"
            onClick={() => handleCreateOption("Vídeo")}
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Video className="w-6 h-6 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-medium">Vídeo</p>
              <p className="text-sm text-muted-foreground">Enviar um novo vídeo</p>
            </div>
          </Button>

          <Button
            variant="outline"
            className="w-full h-auto py-4 flex items-center gap-4 justify-start"
            onClick={() => handleCreateOption("Série")}
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Film className="w-6 h-6 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-medium">Série/Novela</p>
              <p className="text-sm text-muted-foreground">Criar uma nova série</p>
            </div>
          </Button>

          <Button
            variant="outline"
            className="w-full h-auto py-4 flex items-center gap-4 justify-start"
            onClick={() => handleCreateOption("Canal")}
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Tv className="w-6 h-6 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-medium">Canal</p>
              <p className="text-sm text-muted-foreground">Criar um novo canal</p>
            </div>
          </Button>
        </div>
      </main>

      <BottomNav activeTab="create" onTabChange={(tab) => {
        if (tab === "home") navigate("/");
        else if (tab === "shorts") navigate("/search");
        else if (tab === "subscriptions") navigate("/library");
        else if (tab === "profile") navigate("/profile");
      }} />
    </div>
  );
};

export default Create;
