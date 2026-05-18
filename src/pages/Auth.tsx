import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, Eye, EyeOff, Mail, Clock } from "lucide-react";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "A senha deve ter no mínimo 6 caracteres"),
});

const signupSchema = z.object({
  firstName: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(50, "Nome muito longo"),
  lastName: z.string().min(2, "Sobrenome deve ter no mínimo 2 caracteres").max(50, "Sobrenome muito longo"),
  address: z.string().max(200, "Endereço muito longo").optional().or(z.literal("")),
  cep: z.string().regex(/^\d{5}-?\d{3}$/, "CEP inválido. Use o formato 00000-000").optional().or(z.literal("")),
  neighborhood: z.string().max(100, "Bairro muito longo").optional().or(z.literal("")),
  state: z.string().max(2, "Estado inválido").optional().or(z.literal("")),
  phone: z.string().regex(/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/, "Telefone inválido. Use o formato (XX) XXXXX-XXXX").optional().or(z.literal("")),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "A senha deve ter no mínimo 6 caracteres"),
  confirmPassword: z.string().min(6, "Confirmação de senha obrigatória"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "As senhas não coincidem",
  path: ["confirmPassword"],
});

const formatPhone = (value: string) => {
  const numbers = value.replace(/\D/g, "");
  if (numbers.length <= 2) return numbers.length ? `(${numbers}` : "";
  if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  if (numbers.length <= 11) return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
};

const Auth = () => {
  const navigate = useNavigate();

  // Cadastro de cliente normalmente passa pelo fluxo de pagamento (/assinar).
  // Exceção: quando o link traz ?ref=<subadmin_id>, o cadastro é direto (sem Mercado Pago).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup" && !params.get("ref")) {
      navigate("/assinar", { replace: true });
    }
  }, [navigate]);

  const initialIsLogin = typeof window !== "undefined"
    ? !(new URLSearchParams(window.location.search).get("mode") === "signup")
    : true;
  const [isLogin, setIsLogin] = useState(initialIsLogin);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showEmailConfirmDialog, setShowEmailConfirmDialog] = useState(false);
  const [showPendingPaymentDialog, setShowPendingPaymentDialog] = useState(false);
  const [resumingPayment, setResumingPayment] = useState(false);
  const [pendingFromMp, setPendingFromMp] = useState(false);

  // Form fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [cep, setCep] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [state, setState] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") === "pending") {
      setPendingFromMp(true);
    }
  }, []);

  const checkingPaymentRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") === "pending") {
      setPendingFromMp(true);
    }
  }, []);

  useEffect(() => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const isSignupWithRef = params?.get("mode") === "signup" && !!params?.get("ref");

    // Se for link de cadastro do subadmin (mode=signup&ref=...), faz logout do usuário atual
    // para permitir que um novo cadastro seja feito (caso o superadmin/subadmin teste o próprio link).
    if (isSignupWithRef) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          supabase.auth.signOut();
        }
      });
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (checkingPaymentRef.current) return;
      if (session?.user) {
        navigate("/");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (checkingPaymentRef.current) return;
      if (session?.user) {
        navigate("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(formatPhone(e.target.value));
  };

  const formatCep = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 5) return numbers;
    return `${numbers.slice(0, 5)}-${numbers.slice(5, 8)}`;
  };

  const handleCepChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCep(formatCep(e.target.value));
  };

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setAddress("");
    setCep("");
    setNeighborhood("");
    setState("");
    setPhone("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLogin) {
      const validation = loginSchema.safeParse({ email, password });
      if (!validation.success) {
        toast({
          title: "Erro de validação",
          description: validation.error.errors[0].message,
          variant: "destructive",
        });
        return;
      }
    } else {
      const validation = signupSchema.safeParse({ 
        firstName, 
        lastName, 
        address,
        cep,
        neighborhood,
        state, 
        phone, 
        email, 
        password, 
        confirmPassword 
      });
      if (!validation.success) {
        toast({
          title: "Erro de validação",
          description: validation.error.errors[0].message,
          variant: "destructive",
        });
        return;
      }
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        checkingPaymentRef.current = true;
        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            throw new Error("Email ou senha incorretos");
          }
          if (error.message.toLowerCase().includes("email not confirmed")) {
            setShowEmailConfirmDialog(true);
            setIsLoading(false);
            return;
          }
          throw error;
        }

        // Verifica se tem pagamento pendente sem aprovação
        if (signInData.user) {
          const { data: approved } = await supabase
            .from("mp_payments")
            .select("id")
            .eq("user_id", signInData.user.id)
            .eq("status", "approved")
            .limit(1)
            .maybeSingle();

          if (!approved) {
            const { data: pending } = await supabase
              .from("mp_payments")
              .select("id")
              .eq("user_id", signInData.user.id)
              .eq("status", "pending")
              .limit(1)
              .maybeSingle();

            if (pending) {
              await supabase.auth.signOut();
              setShowPendingPaymentDialog(true);
              setIsLoading(false);
              return;
            }
          }
        }

        checkingPaymentRef.current = false;
        toast({ title: "Login realizado com sucesso!" });
        navigate("/");
      } else {
        const refParam = new URLSearchParams(window.location.search).get("ref");
        const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const createdByAdmin = refParam && uuidRe.test(refParam) ? refParam : undefined;

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              address: address.trim(),
              cep: cep.trim(),
              neighborhood: neighborhood.trim(),
              state: state.trim().toUpperCase(),
              phone: phone || "",
              ...(createdByAdmin ? { created_by_admin: createdByAdmin } : {}),
            },
          },
        });
        
        if (error) {
          if (error.message.includes("already registered")) {
            throw new Error("Este email já está cadastrado");
          }
          if (error.message.toLowerCase().includes("weak") || error.message.toLowerCase().includes("known to be")) {
            throw new Error("Esta senha é muito fraca ou já foi vazada em outros sites. Por favor, escolha uma senha mais forte (use letras maiúsculas, minúsculas, números e símbolos).");
          }
          if (error.message.toLowerCase().includes("password should be at least")) {
            throw new Error("A senha deve ter no mínimo 6 caracteres.");
          }
          throw error;
        }

        // Profile is automatically created by the database trigger from signup metadata.
        // Fallback: try to insert profile if a session was established (e.g. auto-confirm enabled).
        if (data.user && data.session) {
          await supabase
            .from("profiles")
            .upsert({
              user_id: data.user.id,
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              address: address.trim() || null,
              cep: cep.trim() || null,
              neighborhood: neighborhood.trim() || null,
              state: state.trim().toUpperCase() || null,
              phone: phone || null,
            }, { onConflict: 'user_id' });
        }
        
        toast({ 
          title: "Cadastro realizado!",
          description: "Aguarde a aprovação do administrador para acessar a plataforma.",
        });
        resetForm();
        setIsLogin(true);
      }
    } catch (error: any) {
      checkingPaymentRef.current = false;
      toast({
        title: "Erro",
        description: error.message || "Ocorreu um erro. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResumePayment = async () => {
    setResumingPayment(true);
    try {
      const { data, error } = await supabase.functions.invoke("mp-resume-payment", {
        body: { email, password },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.init_point) {
        window.location.href = data.init_point;
        return;
      }
      throw new Error("Não foi possível retomar o pagamento");
    } catch (e: any) {
      toast({
        title: "Erro ao retomar pagamento",
        description: e.message || "Tente novamente",
        variant: "destructive",
      });
      setResumingPayment(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <button 
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
          <CardTitle>{isLogin ? "Entrar" : "Criar conta"}</CardTitle>
          <CardDescription>
            {isLogin 
              ? "Entre com sua conta" 
              : "Preencha os dados para criar sua conta"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingFromMp && isLogin && (
            <div className="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
              <p className="font-medium text-amber-700 dark:text-amber-400">
                Seu pagamento ficou pendente
              </p>
              <p className="text-muted-foreground mt-1">
                Faça login com o e-mail e senha cadastrados para continuar o pagamento.
              </p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            {!isLogin && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="firstName">Nome *</Label>
                    <Input
                      id="firstName"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="João"
                      required={!isLogin}
                      disabled={isLoading}
                      maxLength={50}
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Sobrenome *</Label>
                    <Input
                      id="lastName"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Silva"
                      required={!isLogin}
                      disabled={isLoading}
                      maxLength={50}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="address">Endereço</Label>
                  <Input
                    id="address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Rua, número"
                    disabled={isLoading}
                    maxLength={200}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="cep">CEP</Label>
                    <Input
                      id="cep"
                      type="text"
                      value={cep}
                      onChange={handleCepChange}
                      placeholder="00000-000"
                      disabled={isLoading}
                      maxLength={9}
                    />
                  </div>
                  <div>
                    <Label htmlFor="neighborhood">Bairro</Label>
                    <Input
                      id="neighborhood"
                      type="text"
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      placeholder="Centro"
                      disabled={isLoading}
                      maxLength={100}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="state">Estado (UF)</Label>
                    <Input
                      id="state"
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value.toUpperCase())}
                      placeholder="SP"
                      disabled={isLoading}
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Telefone com DDD</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={handlePhoneChange}
                      placeholder="(11) 99999-9999"
                      disabled={isLoading}
                      maxLength={15}
                    />
                  </div>
                </div>
              </>
            )}
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                disabled={isLoading}
                autoComplete={isLogin ? "username" : "off"}
              />
            </div>
            <div>
              <Label htmlFor="password">Senha *</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                  minLength={6}
                  className="pr-10"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {!isLogin && (
              <div>
                <Label htmlFor="confirmPassword">Repetir senha *</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required={!isLogin}
                    disabled={isLoading}
                    minLength={6}
                    className="pr-10"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isLogin ? "Entrar" : "Criar conta"}
            </Button>
          </form>
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                if (isLogin) {
                  navigate("/assinar");
                } else {
                  setIsLogin(true);
                  resetForm();
                }
              }}
              className="text-sm text-muted-foreground hover:text-primary"
              disabled={isLoading}
            >
              {isLogin 
                ? "Não tem conta? Assinar agora" 
                : "Já tem conta? Entrar"}
            </button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showEmailConfirmDialog} onOpenChange={setShowEmailConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-7 w-7 text-primary" />
            </div>
            <DialogTitle className="text-center text-xl">Confirme seu e-mail</DialogTitle>
            <DialogDescription className="text-center text-base pt-2">
              Por favor, enviamos um e-mail de confirmação para o e-mail cadastrado. Acesse o seu e-mail e confirme o seu cadastro.
              <br /><br />
              Obrigado!
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            <Button onClick={() => setShowEmailConfirmDialog(false)} className="w-full sm:w-auto">
              Entendi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showPendingPaymentDialog} onOpenChange={setShowPendingPaymentDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15">
              <Clock className="h-7 w-7 text-amber-600" />
            </div>
            <DialogTitle className="text-center text-xl">Pagamento pendente</DialogTitle>
            <DialogDescription className="text-center text-base pt-2">
              Seu cadastro foi realizado com sucesso, mas o pagamento ainda não foi concluído.
              Para liberar o acesso à plataforma, finalize o pagamento agora.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center flex-col gap-2">
            <Button
              onClick={handleResumePayment}
              disabled={resumingPayment}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              {resumingPayment ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Continuar pagamento
            </Button>
            <Button
              variant="ghost"
              onClick={() => setShowPendingPaymentDialog(false)}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Auth;
