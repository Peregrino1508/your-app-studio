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
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Token: prioriza o que o admin colou no painel; cai pro segredo se vazio
    const { data: tokenRow } = await admin
      .from("app_settings").select("value").eq("key", "mp_access_token").maybeSingle();
    const MP_TOKEN = (tokenRow?.value && tokenRow.value.trim()) || Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN");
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
      // Define a área de acesso do usuário conforme o plano (pública / privada / ambas)
      await admin.from("user_access_settings").upsert(
        { user_id: userId, access_mode: plan.access_mode },
        { onConflict: "user_id" }
      );
      // Garante vínculo do usuário ao subadmin dono do plano
      if ((plan as any).owner_subadmin_id) {
        await admin.from("user_status").update({
          created_by_admin: (plan as any).owner_subadmin_id,
        }).eq("user_id", userId);
      }
      // Não promove a subadmin: permanece como usuário comum (role 'user' já criada pelo trigger)
      // Mantém status pending para cair no fluxo de aprovação do admin
    }

    return new Response("ok", { status: 200, headers: corsHeaders });
  } catch (e) {
    console.error(e);
    return new Response("err", { status: 200 });
  }
});
