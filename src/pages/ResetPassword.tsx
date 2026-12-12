import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, KeyRound, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAppSettings } from "@/hooks/useAppSettings";
import r6tubeLogo from "@/assets/r6tube-logo.png";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const translateAuthError = (msg: string): string => {
  const m = (msg || "").toLowerCase();
  if (m.includes("known to be weak") || m.includes("weak") || m.includes("easy to guess")) {
    return "Esta senha é considerada fraca e fácil de adivinhar. Escolha uma senha mais forte, com letras maiúsculas, minúsculas, números e símbolos.";
  }
  if (m.includes("password should be at least")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  if (m.includes("same password") || m.includes("new password should be different")) {
    return "A nova senha deve ser diferente da senha atual.";
  }
  if (m.includes("invalid") && m.includes("token")) {
    return "Link de redefinição inválido ou expirado. Solicite um novo link.";
  }
  if (m.includes("expired")) {
    return "O link de redefinição expirou. Solicite um novo link.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }
  if (m.includes("user not found") || m.includes("not found")) {
    return "Usuário não encontrado. Verifique o e-mail digitado.";
  }
  if (m.includes("network") || m.includes("failed to fetch")) {
    return "Falha de conexão. Verifique sua internet e tente novamente.";
  }
  return msg || "Não foi possível concluir a operação. Tente novamente.";
};


const ResetPassword = () => {
  const navigate = useNavigate();
  const { settings } = useAppSettings();
  const [mode, setMode] = useState<"request" | "update">("request");
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorDialog, setErrorDialog] = useState<string | null>(null);
  // Contas com autenticador (MFA): o Supabase só deixa trocar a senha depois de confirmar o código
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  useEffect(() => {
    if (mode !== "update") return;
    const checkMfa = async () => {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.nextLevel !== "aal2" || aal.currentLevel === "aal2") return;
      const { data } = await supabase.auth.mfa.listFactors();
      const factor = data?.totp?.find((f) => f.status === "verified");
      if (factor) setMfaFactorId(factor.id);
    };
    checkMfa();
  }, [mode]);

  // Detect recovery flow: Supabase puts type=recovery in the URL hash and signs in temporarily
  useEffect(() => {
    const hash = window.location.hash;
    const isRecovery = hash.includes("type=recovery");

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("update");
        setCheckingSession(false);
      }
    });

    // Also check current session in case event already fired
    supabase.auth.getSession().then(({ data }) => {
      if (isRecovery || data.session) {
        // Only switch to update mode if we have a recovery hash; otherwise keep request mode
        if (isRecovery) setMode("update");
      }
      setCheckingSession(false);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setEmailSent(true);
      toast({
        title: "E-mail enviado",
        description: "Verifique sua caixa de entrada e spam.",
      });
    } catch (err: any) {
      setErrorDialog(translateAuthError(err?.message));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setErrorDialog("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorDialog("As senhas não coincidem. Digite a mesma senha nos dois campos.");
      return;
    }
    if (mfaFactorId && mfaCode.length !== 6) {
      setErrorDialog("Digite o código de 6 dígitos do seu aplicativo autenticador.");
      return;
    }
    setLoading(true);
    try {
      if (mfaFactorId) {
        const { error: mfaError } = await supabase.auth.mfa.challengeAndVerify({
          factorId: mfaFactorId,
          code: mfaCode,
        });
        if (mfaError) {
          setMfaCode("");
          setErrorDialog("Código do autenticador incorreto ou vencido. Abra o aplicativo e digite o código atual.");
          return;
        }
        setMfaFactorId(null);
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      toast({ title: "Senha alterada", description: "Você já pode fazer login." });
      await supabase.auth.signOut();
      setTimeout(() => navigate("/auth"), 1500);
    } catch (err: any) {
      setErrorDialog(translateAuthError(err?.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <img
            src={settings.platform_logo || r6tubeLogo}
            alt={settings.platform_name}
            className="h-16 mb-3 object-contain"
          />
          <h1 className="text-2xl font-bold text-foreground">{settings.platform_name}</h1>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
          {checkingSession ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : mode === "request" ? (
            emailSent ? (
              <div className="text-center space-y-3 py-4">
                <Mail className="w-12 h-12 text-primary mx-auto" />
                <h2 className="text-lg font-semibold">Verifique seu e-mail</h2>
                <p className="text-sm text-muted-foreground">
                  Enviamos um link para <strong>{email}</strong>. Clique no link
                  para redefinir sua senha. Confira também a pasta de spam.
                </p>
                <Button variant="outline" className="w-full mt-2" onClick={() => navigate("/auth")}>
                  Voltar ao login
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRequest} className="space-y-4">
                <div className="text-center space-y-1">
                  <KeyRound className="w-10 h-10 text-primary mx-auto mb-2" />
                  <h2 className="text-lg font-semibold">Recuperar senha</h2>
                  <p className="text-sm text-muted-foreground">
                    Digite o e-mail cadastrado para receber o link de redefinição.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enviar link"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => navigate("/auth")}
                >
                  Voltar ao login
                </Button>
              </form>
            )
          ) : success ? (
            <div className="text-center space-y-3 py-4">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
              <h2 className="text-lg font-semibold">Senha alterada!</h2>
              <p className="text-sm text-muted-foreground">Redirecionando para o login...</p>
            </div>
          ) : (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="text-center space-y-1">
                <KeyRound className="w-10 h-10 text-primary mx-auto mb-2" />
                <h2 className="text-lg font-semibold">Definir nova senha</h2>
                <p className="text-sm text-muted-foreground">Escolha uma senha forte de pelo menos 6 caracteres.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Nova senha</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirmar senha</Label>
                <Input
                  id="confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              {mfaFactorId && (
                <div className="space-y-2">
                  <Label htmlFor="mfaCode">Código do autenticador</Label>
                  <Input
                    id="mfaCode"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className="text-center text-xl tracking-widest"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Sua conta tem verificação em duas etapas. Digite o código de 6 dígitos do aplicativo autenticador.
                  </p>
                </div>
              )}
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Salvar nova senha"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>

      <AlertDialog open={!!errorDialog} onOpenChange={(open) => !open && setErrorDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="w-5 h-5" />
              Não foi possível continuar
            </AlertDialogTitle>
            <AlertDialogDescription className="text-foreground/90 whitespace-pre-line">
              {errorDialog}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setErrorDialog(null)}>Entendi</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ResetPassword;
