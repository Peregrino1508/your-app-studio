import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { CreditCard, Copy, Globe, Lock, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

type AccessMode = "public_only" | "private_only" | "both";

interface Plan {
  id: string; tier: string; name: string;
  price_cents: number; duration_days: number; is_active: boolean;
  access_mode: AccessMode;
}

const ACCESS_OPTIONS: { value: AccessMode; label: string; icon: any }[] = [
  { value: "public_only", label: "Pública", icon: Globe },
  { value: "private_only", label: "Privada", icon: Lock },
  { value: "both", label: "Ambas", icon: Layers },
];

const MercadoPagoSettings = () => {
  const [open, setOpen] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);

  const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const webhookUrl = `https://${projectRef}.supabase.co/functions/v1/mp-webhook`;

  const load = async () => {
    const { data } = await supabase.from("mp_plans").select("*").order("price_cents");
    setPlans((data || []) as Plan[]);
  };

  useEffect(() => { if (open) load(); }, [open]);

  const updatePlan = async (id: string, patch: Partial<Plan>) => {
    const { error } = await supabase.from("mp_plans").update(patch).eq("id", id);
    if (error) return toast.error(error.message);
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-start gap-3">
          <CreditCard className="w-5 h-5" /> Mercado Pago
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Configurações do Mercado Pago</DialogTitle></DialogHeader>

        <Card className="p-4">
          <Label className="text-sm font-semibold">URL do Webhook (cole no painel do Mercado Pago)</Label>
          <div className="flex gap-2 mt-2">
            <Input readOnly value={webhookUrl} />
            <Button size="icon" variant="outline" onClick={() => {
              navigator.clipboard.writeText(webhookUrl);
              toast.success("Copiado!");
            }}><Copy className="w-4 h-4" /></Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Configure no Mercado Pago → Suas integrações → Webhooks. Eventos: <code>payment</code>.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            As chaves <code>MERCADO_PAGO_ACCESS_TOKEN</code> e <code>MERCADO_PAGO_PUBLIC_KEY</code> devem ser adicionadas como segredos no painel da plataforma.
          </p>
        </Card>

        <div className="space-y-4">
          {plans.map((plan) => (
            <Card key={plan.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg">{plan.name}</h3>
                <div className="flex items-center gap-2">
                  <Label className="text-sm">Ativo</Label>
                  <Switch checked={plan.is_active} onCheckedChange={(v) => updatePlan(plan.id, { is_active: v })} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">Nome</Label>
                  <Input value={plan.name} onBlur={(e) => updatePlan(plan.id, { name: e.target.value })}
                    onChange={(e) => setPlans((p) => p.map((x) => x.id === plan.id ? { ...x, name: e.target.value } : x))} />
                </div>
                <div>
                  <Label className="text-xs">Preço (R$)</Label>
                  <Input type="number" step="0.01" value={(plan.price_cents / 100).toFixed(2)}
                    onChange={(e) => setPlans((p) => p.map((x) => x.id === plan.id ? { ...x, price_cents: Math.round(parseFloat(e.target.value || "0") * 100) } : x))}
                    onBlur={(e) => updatePlan(plan.id, { price_cents: Math.round(parseFloat(e.target.value || "0") * 100) })} />
                </div>
                <div>
                  <Label className="text-xs">Validade (dias)</Label>
                  <Input type="number" value={plan.duration_days}
                    onChange={(e) => setPlans((p) => p.map((x) => x.id === plan.id ? { ...x, duration_days: parseInt(e.target.value || "0") } : x))}
                    onBlur={(e) => updatePlan(plan.id, { duration_days: parseInt(e.target.value || "0") })} />
                </div>
              </div>

              <div>
                <Label className="text-xs mb-2 block">Área de acesso liberada por este plano</Label>
                <div className="flex gap-2 flex-wrap">
                  {ACCESS_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = plan.access_mode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updatePlan(plan.id, { access_mode: opt.value })}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2 rounded-md border text-sm transition-colors",
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background hover:bg-muted border-border"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="p-4 bg-muted/50">
          <p className="text-sm">Link público para clientes: <code>/assinar</code></p>
        </Card>
      </DialogContent>
    </Dialog>
  );
};

export default MercadoPagoSettings;
