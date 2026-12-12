// Retoma um pagamento pendente para um usuário já cadastrado.
// Recebe { email, password }, verifica credenciais, encontra o mp_payment 'pending'
// mais recente, cria uma nova preferência no Mercado Pago e devolve init_point.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return new Response(JSON.stringify({ error: "Email e senha obrigatórios" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const anon = createClient(SUPABASE_URL, ANON);

    // Verifica credenciais
    const { data: signIn, error: signErr } = await anon.auth.signInWithPassword({ email, password });
    if (signErr || !signIn.user) {
      return new Response(JSON.stringify({ error: "Credenciais inválidas" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = signIn.user.id;

    // Já tem pagamento aprovado?
    const { data: approved } = await admin.from("mp_payments")
      .select("id").eq("user_id", userId).eq("status", "approved").limit(1).maybeSingle();
    if (approved) {
      return new Response(JSON.stringify({ error: "Pagamento já foi aprovado" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Encontra pagamento pendente mais recente
    const { data: pending } = await admin.from("mp_payments")
      .select("*").eq("user_id", userId).eq("status", "pending")
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!pending) {
      return new Response(JSON.stringify({ error: "Nenhum pagamento pendente encontrado" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: plan } = await admin.from("mp_plans")
      .select("*").eq("tier", pending.plan_tier).eq("is_active", true).single();
    if (!plan) {
      return new Response(JSON.stringify({ error: "Plano não disponível" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: tokenRow } = await admin
      .from("app_settings").select("value").eq("key", "mp_access_token").maybeSingle();
    const MP_TOKEN = (tokenRow?.value && tokenRow.value.trim()) || Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN");
    if (!MP_TOKEN) {
      return new Response(JSON.stringify({ error: "Mercado Pago não configurado" }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const origin = req.headers.get("origin") || Deno.env.get("PUBLIC_SITE_URL") || "https://r6-xplayer.r6conect.com.br";
    const prefBody = {
      items: [{
        title: `Plano ${plan.name}`,
        quantity: 1,
        unit_price: plan.price_cents / 100,
        currency_id: "BRL",
      }],
      payer: { email, name: pending.name },
      back_urls: {
        success: `${origin}/assinar?status=success`,
        failure: `${origin}/auth?payment=pending`,
        pending: `${origin}/auth?payment=pending`,
      },
      // O Mercado Pago recusa auto_return quando o site é http (ex.: localhost); só liga em https
      ...(origin.startsWith("https://") ? { auto_return: "approved" } : {}),
      notification_url: `${SUPABASE_URL}/functions/v1/mp-webhook`,
      external_reference: userId,
      metadata: { user_id: userId, plan_tier: pending.plan_tier },
    };

    const prefRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${MP_TOKEN}` },
      body: JSON.stringify(prefBody),
    });
    const pref = await prefRes.json();
    if (!prefRes.ok) {
      console.error("MP error:", pref);
      return new Response(JSON.stringify({ error: "Erro Mercado Pago" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await admin.from("mp_payments").update({
      mp_preference_id: pref.id,
      updated_at: new Date().toISOString(),
    }).eq("id", pending.id);

    return new Response(JSON.stringify({ init_point: pref.init_point }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
