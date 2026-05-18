import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CreditCard, Copy, Globe, Lock, Layers, Eye, EyeOff, ShieldCheck, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

type AccessMode = "public_only" | "private_only" | "both";

interface Plan {
  id: string; tier: string; name: string;
  price_cents: number; duration_days: number; is_active: boolean;
  access_mode: AccessMode;
  owner_subadmin_id: string | null;
}

interface SubadminOption {
  user_id: string;
  label: string;
}

const ACCESS_OPTIONS: { value: AccessMode; label: string; icon: any }[] = [
  { value: "public_only", label: "Pública", icon: Globe },
  { value: "private_only", label: "Privada", icon: Lock },
  { value: "both", label: "Ambas", icon: Layers },
];

type PopupKind = "success" | "error" | "warning";
interface PopupState {
  open: boolean;
  kind: PopupKind;
  title: string;
  message: string;
}

const MercadoPagoSettings = () => {
  const [open, setOpen] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subadmins, setSubadmins] = useState<SubadminOption[]>([]);
  const [publicKey, setPublicKey] = useState("");
  const [userId, setUserId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [popup, setPopup] = useState<PopupState>({
    open: false, kind: "success", title: "", message: "",
  });

  const showPopup = (kind: PopupKind, title: string, message: string) =>
    setPopup({ open: true, kind, title, message });

  const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const webhookUrl = `https://${projectRef}.supabase.co/functions/v1/mp-webhook`;

  const load = async () => {
    const [{ data: pData, error: pError }, { data: sData, error: sError }] = await Promise.all([
      supabase.from("mp_plans").select("*").order("price_cents"),
      supabase.from("app_settings").select("key,value").in("key", ["mp_public_key", "mp_user_id", "mp_access_token"]),
    ]);
    if (pError) {
      console.error("[mp settings] plans load error:", pError);
      showPopup("error", "Erro ao carregar planos", pError.message);
      return;
    }
    if (sError) {
      console.error("[mp settings] credentials load error:", sError);
      showPopup("error", "Erro ao carregar credenciais", sError.message);
      return;
    }
    setPlans((pData || []) as Plan[]);
    const map = Object.fromEntries((sData || []).map((r: any) => [r.key, r.value]));
    setPublicKey(map.mp_public_key || "");
    setUserId(map.mp_user_id || "");
    setAccessToken(map.mp_access_token || "");

    // Carrega lista de subadmins (admin pode ver todos por RLS)
    const { data: roleRows } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "subadmin");
    const ids = (roleRows || []).map((r: any) => r.user_id);
    if (ids.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name")
        .in("user_id", ids);
      const profMap = new Map((profs || []).map((p: any) => [p.user_id, p]));
      setSubadmins(
        ids.map((id: string) => {
          const p: any = profMap.get(id);
          const label = p ? `${p.first_name || ""} ${p.last_name || ""}`.trim() || id.slice(0, 8) : id.slice(0, 8);
          return { user_id: id, label };
        })
      );
    } else {
      setSubadmins([]);
    }
  };

  useEffect(() => { if (open) load(); }, [open]);

  const labelFor = (key: string) =>
    key === "mp_access_token" ? "Access Token"
    : key === "mp_public_key" ? "Public Key (Ao adicionar fica oculto)"
    : key === "mp_user_id" ? "User ID (número da conta MP - fica oculto)"
    : key;

  const saveSetting = async (key: string, value: string) => {
    const trimmed = (value || "").trim();
    const label = labelFor(key);
    if (!trimmed) {
      showPopup(
        "warning",
        "Mercado Pago não cadastrado",
        `O campo "${label}" está vazio. Preencha o valor antes de salvar.`,
      );
      return;
    }
    const { data: existing, error: selErr } = await supabase
      .from("app_settings")
      .select("id")
      .eq("key", key)
      .maybeSingle();
    if (selErr) {
      console.error("[mp settings] select error:", selErr);
      showPopup("error", "Erro ao consultar credenciais", selErr.message);
      return;
    }
    if (existing?.id) {
      const { error: updErr } = await supabase
        .from("app_settings")
        .update({ value: trimmed, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
      if (updErr) {
        console.error("[mp settings] update error:", updErr);
        showPopup("error", `Erro ao salvar ${label}`, updErr.message);
        return;
      }
    } else {
      const { error: insErr } = await supabase
        .from("app_settings")
        .insert({ key, value: trimmed });
      if (insErr) {
        console.error("[mp settings] insert error:", insErr);
        showPopup("error", `Erro ao salvar ${label}`, insErr.message);
        return;
      }
    }
    await load();
    showPopup(
      "success",
      "Credencial salva!",
      `${label} foi gravado com sucesso no Mercado Pago.`,
    );
  };

  const updatePlan = async (id: string, patch: Partial<Plan>) => {
    const { error } = await supabase.from("mp_plans").update(patch).eq("id", id);
    if (error) {
      showPopup("error", "Erro ao atualizar plano", error.message);
      return;
    }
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

        <Card className="p-4 space-y-4">
          <div>
            <Label className="text-sm font-semibold">URL do Webhook (cole no painel do Mercado Pago)</Label>
            <div className="flex gap-2 mt-2">
              <Input readOnly value={webhookUrl} />
              <Button size="icon" variant="outline" onClick={() => {
                navigator.clipboard.writeText(webhookUrl);
                showPopup("success", "URL copiada", "A URL do webhook foi copiada para a área de transferência.");
              }}><Copy className="w-4 h-4" /></Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Mercado Pago → Suas integrações → Webhooks. Eventos: <code>payment</code>.
            </p>
          </div>

          <div className="border-t pt-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Credenciais da sua conta Mercado Pago
            </div>

            <div>
              <Label className="text-xs">Access Token (privado)</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  type={showToken ? "text" : "password"}
                  placeholder="APP_USR-..."
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                />
                <Button size="icon" variant="outline" onClick={() => setShowToken((v) => !v)}>
                  {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
                <Button onClick={() => saveSetting("mp_access_token", accessToken)}>Salvar</Button>
              </div>
              <p className="text-xs text-amber-500 mt-1">
                ⚠️ Chave secreta. Não compartilhe. Use sempre o token de produção quando for cobrar de verdade.
              </p>
            </div>

            <div>
              <Label className="text-xs">Public Key (Ao adicionar fica oculto)</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  placeholder="APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  value={publicKey}
                  onChange={(e) => setPublicKey(e.target.value)}
                />
                <Button onClick={() => saveSetting("mp_public_key", publicKey)}>Salvar</Button>
              </div>
            </div>

            <div>
              <Label className="text-xs">User ID (número da conta MP - fica oculto)</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  placeholder="123456789"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                />
                <Button onClick={() => saveSetting("mp_user_id", userId)}>Salvar</Button>
              </div>
            </div>
          </div>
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

              <div>
                <Label className="text-xs mb-2 block">Subadmin dono deste plano (novos cadastros entram na área dele)</Label>
                <select
                  className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm"
                  value={plan.owner_subadmin_id || ""}
                  onChange={(e) => updatePlan(plan.id, { owner_subadmin_id: e.target.value || null })}
                >
                  <option value="">— Nenhum (sem dono) —</option>
                  {subadmins.map((s) => (
                    <option key={s.user_id} value={s.user_id}>{s.label}</option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  Ao pagar este plano, o usuário vira membro comum vinculado a este subadmin.
                </p>
              </div>
            </Card>
          ))}
        </div>

        <Card className="p-4 bg-muted/50 space-y-2">
          <Label className="text-sm font-semibold">Link público de assinatura (envie para seus clientes)</Label>
          <div className="flex gap-2">
            <Input readOnly value={`${window.location.origin.includes("lovableproject.com") || window.location.origin.includes("id-preview--") || window.location.origin.includes("localhost") ? "https://r6tubeplayer.lovable.app" : window.location.origin}/assinar`} />
            <Button size="icon" variant="outline" onClick={() => {
              const origin = window.location.origin;
              const publicOrigin = origin.includes("lovableproject.com") || origin.includes("id-preview--") || origin.includes("localhost") || origin.includes("127.0.0.1")
                ? "https://r6tubeplayer.lovable.app"
                : origin;
              navigator.clipboard.writeText(`${publicOrigin}/assinar`);
              showPopup("success", "Link copiado!", "O link público de assinatura foi copiado. Envie para seus clientes.");
            }}><Copy className="w-4 h-4" /></Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Os clientes verão os planos e valores configurados acima e poderão pagar via Mercado Pago.
          </p>
        </Card>
      </DialogContent>

      <AlertDialog open={popup.open} onOpenChange={(o) => setPopup((p) => ({ ...p, open: o }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {popup.kind === "success" && <CheckCircle2 className="w-5 h-5 text-green-500" />}
              {popup.kind === "error" && <XCircle className="w-5 h-5 text-destructive" />}
              {popup.kind === "warning" && <AlertTriangle className="w-5 h-5 text-amber-500" />}
              {popup.title}
            </AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">
              {popup.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setPopup((p) => ({ ...p, open: false }))}>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};

export default MercadoPagoSettings;
