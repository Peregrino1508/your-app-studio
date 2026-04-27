import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { CreditCard, Copy } from "lucide-react";

interface Plan {
  id: string; tier: string; name: string;
  price_cents: number; duration_days: number; is_active: boolean;
}
interface Channel { id: string; name: string }

const MercadoPagoSettings = () => {
  const [open, setOpen] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [planChannels, setPlanChannels] = useState<Record<string, Set<string>>>({});

  const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const webhookUrl = `https://${projectRef}.supabase.co/functions/v1/mp-webhook`;

  const load = async () => {
    const [{ data: p }, { data: c }, { data: pc }] = await Promise.all([
      supabase.from("mp_plans").select("*").order("price_cents"),
      supabase.from("channels").select("id,name").order("name"),
      supabase.from("mp_plan_channels").select("plan_id,channel_id"),
    ]);
    setPlans((p || []) as Plan[]);
    setChannels((c || []) as Channel[]);
    const map: Record<string, Set<string>> = {};
    (pc || []).forEach((r: any) => {
      if (!map[r.plan_id]) map[r.plan_id] = new Set();
      map[r.plan_id].add(r.channel_id);
    });
    setPlanChannels(map);
  };

  useEffect(() => { if (open) load(); }, [open]);

  const updatePlan = async (id: string, patch: Partial<Plan>) => {
    const { error } = await supabase.from("mp_plans").update(patch).eq("id", id);
    if (error) return toast.error(error.message);
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const toggleChannel = async (planId: string, channelId: string, checked: boolean) => {
    if (checked) {
      await supabase.from("mp_plan_channels").insert({ plan_id: planId, channel_id: channelId });
    } else {
      await supabase.from("mp_plan_channels").delete().match({ plan_id: planId, channel_id: channelId });
    }
    setPlanChannels((prev) => {
      const next = { ...prev };
      if (!next[planId]) next[planId] = new Set();
      const s = new Set(next[planId]);
      checked ? s.add(channelId) : s.delete(channelId);
      next[planId] = s;
      return next;
    });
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
                <Label className="text-xs mb-2 block">Canais incluídos neste plano</Label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded p-2">
                  {channels.map((ch) => {
                    const checked = planChannels[plan.id]?.has(ch.id) || false;
                    return (
                      <label key={ch.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <Checkbox checked={checked} onCheckedChange={(v) => toggleChannel(plan.id, ch.id, !!v)} />
                        {ch.name}
                      </label>
                    );
                  })}
                  {channels.length === 0 && <span className="text-xs text-muted-foreground">Nenhum canal cadastrado.</span>}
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
