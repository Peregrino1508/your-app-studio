import { useEffect, useState } from "react";
import { Clock, LogOut, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const WHATSAPP_NUMBER = "21988937952";
const WHATSAPP_MESSAGE = encodeURIComponent(
  "Olá! Meu painel está vencido e gostaria de renovar meu acesso."
);

const PendingApproval = () => {
  const { user, signOut } = useAuth();
  const [status, setStatus] = useState<"loading" | "pending" | "expired">("loading");
  const [expiredAt, setExpiredAt] = useState<string | null>(null);

  useEffect(() => {
    const checkRealStatus = async () => {
      if (!user) return;

      const { data: statusRow } = await supabase
        .from("user_status")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();

      // If user is approved but isApproved=false reaches this page,
      // it means their subscription expired.
      if (statusRow?.status === "approved") {
        const { data: lastPayment } = await supabase
          .from("mp_payments")
          .select("expires_at")
          .eq("user_id", user.id)
          .eq("status", "approved")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (lastPayment?.expires_at) {
          setExpiredAt(lastPayment.expires_at);
        }
        setStatus("expired");
      } else {
        setStatus("pending");
      }
    };

    checkRealStatus();
  }, [user]);

  const handleRefresh = () => {
    window.location.reload();
  };

  const handleWhatsApp = () => {
    window.open(
      `https://wa.me/55${WHATSAPP_NUMBER}?text=${WHATSAPP_MESSAGE}`,
      "_blank"
    );
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg text-center border-destructive/40">
          <CardHeader>
            <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-xl">Painel Vencido</CardTitle>
            <CardDescription className="text-base leading-relaxed pt-2">
              Olá! Identificamos que o seu acesso à plataforma <strong>está vencido</strong>{" "}
              e por isso foi temporariamente suspenso.
              {expiredAt && (
                <>
                  <br />
                  <span className="text-sm">
                    Vencimento em{" "}
                    <strong>
                      {new Date(expiredAt).toLocaleDateString("pt-BR")}
                    </strong>
                    .
                  </span>
                </>
              )}
              <br />
              <br />
              Para continuar aproveitando todo o conteúdo, é necessário{" "}
              <strong>renovar seu plano</strong>. Entre em contato com o seu
              revendedor pelo WhatsApp abaixo para regularizar seu acesso.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-secondary/40 rounded-lg p-4 space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                Atendimento exclusivo via WhatsApp
              </p>
              <p className="text-lg font-bold text-foreground">
                (21) 98893-7952
              </p>
            </div>

            {user && (
              <p className="text-xs text-muted-foreground">
                Conta: <span className="font-medium">{user.email}</span>
              </p>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={handleWhatsApp}
                className="w-full bg-green-600 hover:bg-green-700 text-white"
              >
                Falar no WhatsApp para renovar
              </Button>
              <Button variant="outline" onClick={handleRefresh} className="w-full">
                <RefreshCw className="w-4 h-4 mr-2" />
                Já renovei — verificar status
              </Button>
              <Button
                variant="ghost"
                onClick={signOut}
                className="w-full text-muted-foreground"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Clock className="w-8 h-8 text-primary" />
          </div>
          <CardTitle>Aguardando Aprovação</CardTitle>
          <CardDescription>
            Seu cadastro foi realizado com sucesso! Aguarde a aprovação do administrador para acessar a plataforma.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {user && (
            <p className="text-sm text-muted-foreground">
              Logado como: <span className="font-medium">{user.email}</span>
            </p>
          )}

          <div className="flex flex-col gap-2">
            <Button variant="outline" onClick={handleRefresh} className="w-full">
              <RefreshCw className="w-4 h-4 mr-2" />
              Verificar Status
            </Button>

            <Button
              variant="ghost"
              onClick={signOut}
              className="w-full text-muted-foreground"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PendingApproval;
