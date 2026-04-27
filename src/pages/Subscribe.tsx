import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";

interface Plan {
  id: string;
  tier: string;
  name: string;
  price_cents: number;
  duration_days: number;
}

const Subscribe = () => {
  const [params] = useSearchParams();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const status = params.get("status");

  useEffect(() => {
    supabase.from("mp_plans").select("*").eq("is_active", true).order("price_cents")
      .then(({ data }) => {
        const list = (data || []) as Plan[];
        setPlans(list);
        if (list[0]) setSelected(list[0].tier);
      });
  }, []);

  const handlePay = async () => {
    if (!name || !email || !password || !selected) {
      toast.error("Preencha todos os campos");
      return;
    }
    if (password.length < 6) {
      toast.error("Senha deve ter no mínimo 6 caracteres");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("mp-create-preference", {
        body: { name, email, password, plan_tier: selected },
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

  if (status === "pending") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold mb-2">Pagamento em análise</h1>
          <p className="text-muted-foreground">
            Assim que for aprovado, o administrador será notificado e seu acesso será liberado.
          </p>
        </Card>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="p-8 max-w-md text-center">
          <Check className="w-16 h-16 mx-auto text-green-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Pagamento recebido!</h1>
          <p className="text-muted-foreground mb-4">
            Sua conta foi criada. Aguarde a aprovação do administrador para acessar a plataforma com o e-mail e senha que você cadastrou.
          </p>
          <Button onClick={() => (window.location.href = "/auth")}>Ir para login</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-center mb-2">Escolha seu plano</h1>
        <p className="text-center text-muted-foreground mb-8">
          Acesso por {plans[0]?.duration_days || 30} dias após confirmação do pagamento
        </p>

        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {plans.map((p) => (
            <Card
              key={p.id}
              onClick={() => setSelected(p.tier)}
              className={`p-6 cursor-pointer transition-all ${
                selected === p.tier ? "ring-2 ring-primary scale-105" : "hover:scale-102"
              }`}
            >
              <h3 className="text-xl font-bold mb-2">{p.name}</h3>
              <div className="text-3xl font-bold mb-1">
                R$ {(p.price_cents / 100).toFixed(2).replace(".", ",")}
              </div>
              <p className="text-sm text-muted-foreground">{p.duration_days} dias de acesso</p>
            </Card>
          ))}
        </div>

        <Card className="p-6 max-w-lg mx-auto">
          <h2 className="text-xl font-semibold mb-4">Seus dados de acesso</h2>
          <div className="space-y-4">
            <div>
              <Label>Nome completo</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label>E-mail</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label>Senha (você usará para fazer login)</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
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
