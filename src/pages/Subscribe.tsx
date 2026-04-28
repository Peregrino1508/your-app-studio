import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Check, Loader2, Eye, EyeOff } from "lucide-react";
import { z } from "zod";

interface Plan {
  id: string;
  tier: string;
  name: string;
  price_cents: number;
  duration_days: number;
}

const formatPhone = (value: string) => {
  const numbers = value.replace(/\D/g, "");
  if (numbers.length <= 2) return numbers.length ? `(${numbers}` : "";
  if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  if (numbers.length <= 11) return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
};

const formatCep = (value: string) => {
  const numbers = value.replace(/\D/g, "");
  if (numbers.length <= 5) return numbers;
  return `${numbers.slice(0, 5)}-${numbers.slice(5, 8)}`;
};

const signupSchema = z.object({
  firstName: z.string().trim().min(2, "Nome deve ter no mínimo 2 caracteres").max(50),
  lastName: z.string().trim().min(2, "Sobrenome deve ter no mínimo 2 caracteres").max(50),
  email: z.string().trim().email("Email inválido"),
  phone: z.string().regex(/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/, "Telefone inválido. Use (XX) XXXXX-XXXX").optional().or(z.literal("")),
  address: z.string().max(200).optional().or(z.literal("")),
  cep: z.string().regex(/^\d{5}-?\d{3}$/, "CEP inválido. Use 00000-000").optional().or(z.literal("")),
  neighborhood: z.string().max(100).optional().or(z.literal("")),
  state: z.string().max(2).optional().or(z.literal("")),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
  confirmPassword: z.string().min(6, "Confirme a senha"),
}).refine((d) => d.password === d.confirmPassword, {
  message: "As senhas não coincidem",
  path: ["confirmPassword"],
});

const Subscribe = () => {
  const [params] = useSearchParams();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [cep, setCep] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [state, setState] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const status = params.get("status");
  const [redirectCountdown, setRedirectCountdown] = useState(5);

  useEffect(() => {
    supabase.from("mp_plans").select("*").eq("is_active", true).order("price_cents")
      .then(({ data }) => {
        const list = (data || []) as Plan[];
        setPlans(list);
        if (list[0]) setSelected(list[0].tier);
      });
  }, []);

  // Redireciona para login quando pagamento foi recebido (success ou pending)
  useEffect(() => {
    if (status === "success" || status === "pending") {
      const interval = setInterval(() => {
        setRedirectCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            window.location.href = "/auth";
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [status]);

  const handlePay = async () => {
    const validation = signupSchema.safeParse({
      firstName, lastName, email, phone, address, cep, neighborhood, state, password, confirmPassword,
    });
    if (!validation.success) {
      toast.error(validation.error.errors[0].message);
      return;
    }
    if (!selected) {
      toast.error("Selecione um plano");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("mp-create-preference", {
        body: {
          name: `${firstName.trim()} ${lastName.trim()}`,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          password,
          phone: phone || "",
          address: address.trim(),
          cep: cep.trim(),
          neighborhood: neighborhood.trim(),
          state: state.trim().toUpperCase(),
          plan_tier: selected,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.init_point) {
        window.location.href = data.init_point;
      } else {
        throw new Error("Não foi possível iniciar pagamento");
      }
    } catch (e: any) {
      toast.error(e.message || "Erro ao processar");
    } finally {
      setLoading(false);
    }
  };

  if (status === "failure") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold mb-2">Pagamento não aprovado</h1>
          <p className="text-muted-foreground mb-4">
            Seu pagamento não foi concluído. Por favor, complete o pagamento para liberar o acesso.
          </p>
          <Button onClick={() => (window.location.href = "/assinar")}>Tentar novamente</Button>
        </Card>
      </div>
    );
  }

  if (status === "pending" || status === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="p-8 max-w-md text-center">
          <Check className="w-16 h-16 mx-auto text-green-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Pagamento efetuado com sucesso!</h1>
          <p className="text-muted-foreground mb-4">
            Sua conta foi criada. Aguarde a aprovação do administrador para acessar a plataforma com o e-mail e senha que você cadastrou.
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            Redirecionando para a tela de login em <span className="font-bold text-primary">{redirectCountdown}</span> segundos...
          </p>
          <Button onClick={() => (window.location.href = "/auth")}>Ir para login agora</Button>
        </Card>
      </div>
    );
  }


  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl md:text-6xl font-extrabold text-center mb-2 bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent drop-shadow-lg">
          Área de Membros no estilo do Youtube
        </h1>
        <h2 className="text-xl md:text-2xl font-semibold text-center mb-2">Escolha o seu plano</h2>
        <p className="text-center text-muted-foreground mb-8 text-sm">
          Acesso por {plans[0]?.duration_days || 30} dias após confirmação do pagamento
        </p>

        <div className="grid md:grid-cols-3 gap-4 mb-8 items-stretch">
          {plans.map((p) => {
            const tierKey = (p.tier || "").toLowerCase();
            const nameKey = (p.name || "").toLowerCase();
            const isBasic = tierKey.includes("basic") || nameKey.includes("básic") || nameKey.includes("basic");
            const isInter = tierKey.includes("inter") || nameKey.includes("inter") || nameKey.includes("médi") || nameKey.includes("medi");
            const features = isBasic
              ? [
                  "Crie uma área de membros com vídeos de baixo custo financeiro para o seu cliente",
                  "Migre os seus clientes para a área pública, privada, ambas as áreas ou vídeos exclusivos por preços mais altos.",
                  "Monte canais personalizados, movimente os canais para o cliente que você quiser.",
                  "Link de cadastro para o seu cliente com checkout embutido. Sino de notificação para saber se o cliente efetuou o pagamento.",
                  "Crie banners personalizados para divulgar seus produtos, ou parceiros.",
                  "Painel para renovar o seu cliente",
                  "Painel de tráfego de dados, e videoaula para você aprender a mexer em todo o sistema.",
                ]
              : isInter
              ? [
                  "Crie uma área de membros com vídeos de médio custo financeiro para o seu cliente.",
                  "Migre os seus clientes para a área pública, privada, ambas as áreas ou vídeos exclusivos por preços mais altos.",
                  "Monte canais personalizados, movimente os canais para o cliente que você quiser.",
                  "Link de cadastro para o seu cliente com checkout embutido. Sino de notificação para saber se o cliente efetuou o pagamento.",
                  "Crie banners personalizados para divulgar seus produtos, ou parceiros.",
                  "Painel para renovar o seu cliente",
                  "Painel de tráfego de dados, e videoaula para você aprender a mexer em todo o sistema.",
                ]
              : [
                  "Crie uma área de membros com vídeos de alto custo financeiro para o seu cliente.",
                  "Migre os seus clientes para a área pública, privada, ambas as áreas ou vídeos exclusivos por preços mais altos.",
                  "Monte canais personalizados, movimente os canais para o cliente que você quiser.",
                  "Link de cadastro para o seu cliente com checkout embutido. Sino de notificação para saber se o cliente efetuou o pagamento.",
                  "Crie banners personalizados para divulgar seus produtos, ou parceiros.",
                  "Painel para renovar o seu cliente.",
                  "Painel de tráfego de dados, e videoaula para você aprender a mexer em todo o sistema.",
                ];
            return (
              <Card
                key={p.id}
                onClick={() => setSelected(p.tier)}
                className={`p-6 cursor-pointer transition-all flex flex-col ${
                  selected === p.tier ? "ring-2 ring-primary scale-105" : "hover:scale-102"
                }`}
              >
                <h3 className="text-xl font-bold mb-2">{p.name}</h3>
                <div className="text-3xl font-bold mb-1">
                  R$ {(p.price_cents / 100).toFixed(2).replace(".", ",")}
                </div>
                <p className="text-sm text-muted-foreground mb-4">{p.duration_days} dias de acesso</p>
                <ul className="space-y-2 text-sm text-left mt-2">
                  {features.map((f, i) => (
                    <li key={i} className="flex gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>

        <Card className="p-6 max-w-2xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">Seus dados de cadastro</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Nome *</Label>
                <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="João" maxLength={50} autoComplete="off" />
              </div>
              <div>
                <Label>Sobrenome *</Label>
                <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Silva" maxLength={50} autoComplete="off" />
              </div>
            </div>

            <div>
              <Label>E-mail *</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" autoComplete="off" />
            </div>

            <div>
              <Label>Número de telefone com DDD/WhatsApp</Label>
              <Input value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="(11) 99999-9999" maxLength={15} autoComplete="off" />
            </div>

            <div>
              <Label>Endereço</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rua, número" maxLength={200} autoComplete="off" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>CEP</Label>
                <Input value={cep} onChange={(e) => setCep(formatCep(e.target.value))} placeholder="00000-000" maxLength={9} autoComplete="off" />
              </div>
              <div>
                <Label>Bairro</Label>
                <Input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Centro" maxLength={100} autoComplete="off" />
              </div>
            </div>

            <div>
              <Label>Estado (UF)</Label>
              <Input value={state} onChange={(e) => setState(e.target.value.toUpperCase())} placeholder="SP" maxLength={2} autoComplete="off" />
            </div>

            <div>
              <Label>Senha * (você usará para fazer login)</Label>
              <div className="relative">
                <Input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="pr-10"
                  autoComplete="new-password"
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" tabIndex={-1}>
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <Label>Confirmar senha *</Label>
              <div className="relative">
                <Input
                  type={showPwd2 ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha"
                  className="pr-10"
                  autoComplete="new-password"
                />
                <button type="button" onClick={() => setShowPwd2(!showPwd2)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" tabIndex={-1}>
                  {showPwd2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button onClick={handlePay} disabled={loading} className="w-full" size="lg">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Pagar com Mercado Pago"}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Após o pagamento, sua conta entra na fila de aprovação. O acesso é liberado pelo administrador.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Subscribe;
