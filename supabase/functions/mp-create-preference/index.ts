// Cria uma preferência de pagamento no Mercado Pago e registra o pagamento como "pending".
// O usuário já cria sua conta (email + senha) ANTES; o acesso só é liberado quando o webhook confirmar.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const {
      name, email, password, plan_tier,
      first_name, last_name, phone, address, cep, neighborhood, state,
    } = body;

    if (!name || !email || !password || !plan_tier) {
      return new Response(JSON.stringify({ error: "Campos obrigatórios faltando" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Token: prioriza o que o admin colou no painel; cai pro segredo se vazio
    const { data: tokenRow } = await admin
      .from("app_settings").select("value").eq("key", "mp_access_token").maybeSingle();
    const MP_TOKEN = (tokenRow?.value && tokenRow.value.trim()) || Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN");

    if (!MP_TOKEN) {
      return new Response(JSON.stringify({ error: "Mercado Pago não configurado. Configure o Access Token no painel." }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Buscar plano
    const { data: plan, error: planErr } = await admin
      .from("mp_plans").select("*").eq("tier", plan_tier).eq("is_active", true).single();
    if (planErr || !plan) {
      return new Response(JSON.stringify({ error: "Plano inválido" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Dono (subadmin) configurado no plano — usuários novos ficam vinculados a ele
    const ownerSubadminId: string | null = (plan as any).owner_subadmin_id || null;

    // Criar usuário (ainda sem aprovação — o webhook libera)
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: {
        name,
        first_name: first_name || name,
        last_name: last_name || "",
        phone: phone || "",
        address: address || "",
        cep: cep || "",
        neighborhood: neighborhood || "",
        state: state || "",
        pending_payment: true,
        ...(ownerSubadminId ? { created_by_admin: ownerSubadminId } : {}),
      },
    });
    if (createErr || !created.user) {
      return new Response(JSON.stringify({ error: createErr?.message || "Erro ao criar usuário" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = created.user.id;

    // Upsert profile com todos os dados (caso o trigger não preencha tudo)
    await admin.from("profiles").upsert({
      user_id: userId,
      first_name: (first_name || name)?.toString().trim() || null,
      last_name: last_name?.toString().trim() || null,
      phone: phone || null,
      address: address?.toString().trim() || null,
      cep: cep?.toString().trim() || null,
      neighborhood: neighborhood?.toString().trim() || null,
      state: (state ? state.toString().trim().toUpperCase() : null) || null,
    }, { onConflict: "user_id" });

    // Define status como pending (não aprovado até o pagamento) e vincula ao subadmin dono do plano
    await admin.from("user_status").upsert(
      { user_id: userId, status: "pending", created_by_admin: ownerSubadminId },
      { onConflict: "user_id" }
    );

    // Cria preferência no Mercado Pago
    const origin = req.headers.get("origin") || "https://r6tubeplayer.lovable.app";
    const prefBody = {
      items: [{
        title: `Plano ${plan.name}`,
        quantity: 1,
        unit_price: plan.price_cents / 100,
        currency_id: "BRL",
      }],
      payer: { email, name },
      back_urls: {
        success: `${origin}/assinar?status=success`,
        failure: `${origin}/auth?payment=pending`,
        pending: `${origin}/auth?payment=pending`,
      },
      auto_return: "approved",
      notification_url: `${SUPABASE_URL}/functions/v1/mp-webhook`,
      external_reference: userId,
      metadata: { user_id: userId, plan_tier },
    };

    const prefRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${MP_TOKEN}` },
      body: JSON.stringify(prefBody),
    });
    const pref = await prefRes.json();
    if (!prefRes.ok) {
      console.error("MP error:", pref);
      return new Response(JSON.stringify({ error: "Erro Mercado Pago", detail: pref }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await admin.from("mp_payments").insert({
      user_id: userId, email, name, plan_tier,
      amount_cents: plan.price_cents, mp_preference_id: pref.id, status: "pending",
    });

    return new Response(JSON.stringify({ init_point: pref.init_point, preference_id: pref.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
