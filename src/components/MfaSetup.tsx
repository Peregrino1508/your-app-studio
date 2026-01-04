import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Loader2, Shield, CheckCircle2 } from "lucide-react";

interface MfaSetupProps {
  onComplete: () => void;
  onCancel?: () => void;
}

export const MfaSetup = ({ onComplete, onCancel }: MfaSetupProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [step, setStep] = useState<"start" | "verify" | "complete">("start");

  const startEnrollment = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Authenticator App",
      });

      if (error) throw error;

      if (data) {
        setQrCode(data.totp.qr_code);
        setSecret(data.totp.secret);
        setFactorId(data.id);
        setStep("verify");
      }
    } catch (error: any) {
      toast({
        title: "Erro ao iniciar configuração",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const verifyAndComplete = async () => {
    if (!factorId || verifyCode.length !== 6) {
      toast({
        title: "Código inválido",
        description: "Por favor, insira o código de 6 dígitos",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId,
      });

      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: verifyCode,
      });

      if (verifyError) throw verifyError;

      // Update MFA settings in database
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error: dbError } = await supabase
          .from("mfa_settings")
          .upsert({
            user_id: user.id,
            is_enrolled: true,
            enrolled_at: new Date().toISOString(),
          }, { onConflict: "user_id" });

        if (dbError) {
          console.error("Error updating MFA settings:", dbError);
        }
      }

      setStep("complete");
      toast({
        title: "MFA configurado com sucesso!",
        description: "Sua conta está agora protegida com autenticação de dois fatores.",
      });

      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (error: any) {
      toast({
        title: "Erro ao verificar código",
        description: error.message || "Código incorreto. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
          <Shield className="w-6 h-6 text-primary" />
        </div>
        <CardTitle>Configurar Autenticação MFA</CardTitle>
        <CardDescription>
          Como administrador, você precisa configurar a autenticação de dois fatores para proteger sua conta.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === "start" && (
          <>
            <p className="text-sm text-muted-foreground text-center">
              Você precisará de um aplicativo autenticador como Google Authenticator, Authy ou 1Password.
            </p>
            <Button 
              onClick={startEnrollment} 
              className="w-full"
              disabled={isLoading}
            >
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Iniciar Configuração
            </Button>
            {onCancel && (
              <Button 
                variant="ghost" 
                onClick={onCancel} 
                className="w-full"
                disabled={isLoading}
              >
                Fazer isso depois
              </Button>
            )}
          </>
        )}

        {step === "verify" && qrCode && (
          <>
            <div className="flex flex-col items-center gap-4">
              <p className="text-sm text-muted-foreground text-center">
                Escaneie o código QR com seu aplicativo autenticador:
              </p>
              <div className="bg-white p-4 rounded-xl shadow-lg">
                <img 
                  src={qrCode} 
                  alt="QR Code para MFA" 
                  className="w-56 h-56"
                />
              </div>
              {secret && (
                <div className="w-full p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-2 text-center">
                    📱 QR não funciona? Insira manualmente:
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <code className="text-sm font-mono bg-background px-3 py-2 rounded border break-all select-all">
                      {secret}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(secret);
                        toast({
                          title: "Código copiado!",
                          description: "Cole no seu aplicativo autenticador.",
                        });
                      }}
                    >
                      Copiar
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    No app autenticador, escolha "Inserir chave manualmente" e cole este código.
                  </p>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="verifyCode">Código de Verificação</Label>
              <Input
                id="verifyCode"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="text-center text-2xl tracking-widest"
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground text-center">
                Digite o código de 6 dígitos do seu aplicativo
              </p>
            </div>
            <Button 
              onClick={verifyAndComplete} 
              className="w-full"
              disabled={isLoading || verifyCode.length !== 6}
            >
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Verificar e Ativar
            </Button>
          </>
        )}

        {step === "complete" && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <p className="text-center text-sm text-muted-foreground">
              MFA configurado com sucesso! Redirecionando...
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};