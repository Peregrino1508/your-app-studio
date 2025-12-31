import { useNavigate } from "react-router-dom";
import { ArrowLeft, Library as LibraryIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

const Library = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-secondary/50 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Biblioteca</h1>
        </div>
      </header>

      <main className="px-4 py-4">
        {!user ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <LibraryIcon className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              Faça login para ver sua biblioteca
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Seus itens salvos aparecerão aqui
            </p>
            <Button onClick={() => navigate("/auth")}>
              Fazer Login
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <LibraryIcon className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              Biblioteca
            </p>
            <p className="text-sm text-muted-foreground">
              Em breve novas funcionalidades estarão disponíveis aqui
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Library;
