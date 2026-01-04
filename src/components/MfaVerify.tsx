import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Loader2, ShieldCheck } from "lucide-react";

interface MfaVerifyProps {
  onVerified: () => void;
  onCancel: () => void;
}

export const MfaVerify = ({ onVerified, onCancel }: MfaVerifyProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [code, setCode] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);

  useEffect(() => {
    // Get the enrolled factor
    const getFactors = async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (!error && data?.totp && data.totp.length > 0) {
        // Get the first verified TOTP factor
        const verifiedFactor = data.totp.find(f => f.status === "verified");
        if (verifiedFactor) {
          setFactorId(verifiedFactor.id);
        }
      }
    };
    getFactors();
  }, []);

  const handleVerify = async () => {
    if (!factorId || code.length !== 6) {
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
        code,
      });

      if (verifyError) throw verifyError;

      toast({
        title: "Verificação bem-sucedida!",
      });
      onVerified();
    } catch (error: any) {
      toast({
        title: "Código incorreto",
        description: "O código inserido não é válido. Tente novamente.",
        variant: "destructive",
      });
      setCode("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    onCancel();
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6 text-primary" />
          </div>
          <CardTitle>Verificação de Dois Fatores</CardTitle>
          <CardDescription>
            Digite o código do seu aplicativo autenticador para continuar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mfaCode">Código de Autenticação</Label>
            <Input
              id="mfaCode"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="text-center text-2xl tracking-widest"
              disabled={isLoading}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && code.length === 6) {
                  handleVerify();
                }
              }}
            />
            <p className="text-xs text-muted-foreground text-center">
              Abra seu aplicativo autenticador e digite o código de 6 dígitos
            </p>
          </div>
          <Button 
            onClick={handleVerify} 
            className="w-full"
            disabled={isLoading || code.length !== 6}
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Verificar
          </Button>
          <Button 
            variant="ghost" 
            onClick={handleSignOut} 
            className="w-full"
            disabled={isLoading}
          >
            Sair
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};