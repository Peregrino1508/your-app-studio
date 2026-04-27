// Webhook do Mercado Pago: ao receber notificação de pagamento aprovado,
// atribui canais do plano ao usuário e marca como aguardando aprovação do admin.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const MP_TOKEN = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (!MP_TOKEN) return new Response("MP not configured", { status: 200 });

    const url = new URL(req.url);
    const body = await req.json().catch(() => ({}));
    const paymentId = body?.data?.id || url.searchParams.get("data.id") || url.searchParams.get("id");
    const type = body?.type || url.searchParams.get("type") || url.searchParams.get("topic");

    if (type !== "payment" || !paymentId) {
      return new Response("ignored", { status: 200, headers: corsHeaders });
    }

    // Busca detalhes do pagamento
    const payRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${MP_TOKEN}` },
    });
    const pay = await payRes.json();
    if (!payRes.ok) {
      console.error("MP fetch error", pay);
      return new Response("err", { status: 200 });
    }

    const userId = pay.external_reference || pay.metadata?.user_id;
    const planTier = pay.metadata?.plan_tier;
    const status = pay.status; // approved | rejected | pending

    if (!userId) return new Response("no user", { status: 200 });

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Atualiza pagamento
    const { data: plan } = await admin.from("mp_plans").select("*").eq("tier", planTier).single();
    const expiresAt = plan ? new Date(Date.now() + plan.duration_days * 86400000).toISOString() : null;

    await admin.from("mp_payments").update({
      mp_payment_id: String(paymentId),
      status: status === "approved" ? "approved" : status === "rejected" ? "rejected" : "pending",
      paid_at: status === "approved" ? new Date().toISOString() : null,
      expires_at: status === "approved" ? expiresAt : null,
    }).eq("user_id", userId).eq("status", "pending");

    if (status === "approved" && plan) {
      // Vincula canais do plano ao usuário
      const { data: planChannels } = await admin
        .from("mp_plan_channels").select("channel_id").eq("plan_id", plan.id);
      if (planChannels?.length) {
        const rows = planChannels.map((c) => ({ user_id: userId, channel_id: c.channel_id }));
        await admin.from("user_channels").upsert(rows, { onConflict: "user_id,channel_id", ignoreDuplicates: true });
      }
      // Mantém status pending para cair no fluxo de aprovação do admin
      // (não muda user_status — admin aprova manualmente como hoje)
    }

    return new Response("ok", { status: 200, headers: corsHeaders });
  } catch (e) {
    console.error(e);
    return new Response("err", { status: 200 });
  }
});
