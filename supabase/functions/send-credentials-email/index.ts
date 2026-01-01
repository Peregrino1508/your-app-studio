import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  to: string;
  email: string;
  password: string;
  isTest?: boolean;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    
    if (!resendApiKey) {
      console.error("RESEND_API_KEY not configured");
      return new Response(
        JSON.stringify({ success: false, error: "API Key do Resend não configurada" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resend = new Resend(resendApiKey);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get request body
    const { to, email, password, isTest }: EmailRequest = await req.json();

    console.log(`Sending credentials email to: ${to}`);

    // Get SMTP settings from database to get sender info
    const { data: smtpSettings } = await supabase
      .from("smtp_settings")
      .select("from_name, from_email")
      .eq("is_active", true)
      .limit(1)
      .single();

    // Use SMTP settings for sender info, or defaults with verified domain
    const fromName = smtpSettings?.from_name || "R6Tube";
    const fromEmail = smtpSettings?.from_email || "noreply@r6produtosdigital.com";

    console.log(`Sending from: ${fromName} <${fromEmail}>`);

    // Email content
    const subject = isTest 
      ? "🧪 Email de Teste - R6Tube" 
      : "🎉 Bem-vindo ao R6Tube - Suas Credenciais de Acesso";

    const htmlContent = isTest
      ? `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: #333333; 
              padding: 40px 20px; 
              margin: 0;
            }
            .container { 
              max-width: 600px; 
              margin: 0 auto; 
              background-color: #ffffff; 
              border-radius: 20px; 
              padding: 40px; 
              box-shadow: 0 20px 60px rgba(0,0,0,0.15);
            }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { 
              font-size: 36px; 
              font-weight: bold; 
              background: linear-gradient(135deg, #e94560 0%, #ff6b8a 100%);
              -webkit-background-clip: text;
              -webkit-text-fill-color: transparent;
              background-clip: text;
            }
            .content { line-height: 1.8; color: #555; }
            .success { 
              background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
              padding: 30px; 
              border-radius: 16px; 
              text-align: center; 
              margin: 25px 0; 
            }
            .success h2 { color: #2d3748; margin: 10px 0; }
            .success p { color: #4a5568; }
            .check { font-size: 60px; margin-bottom: 15px; }
            .footer { 
              text-align: center; 
              margin-top: 30px; 
              color: #a0aec0; 
              font-size: 13px; 
              border-top: 1px solid #e2e8f0;
              padding-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">R6Tube</div>
            </div>
            <div class="content">
              <div class="success">
                <div class="check">✅</div>
                <h2>Configurações de Email Funcionando!</h2>
                <p>Este é um email de teste para confirmar que o envio de emails está correto.</p>
              </div>
              <p style="text-align: center; color: #4a5568;">Se você recebeu este email, significa que o envio de emails está funcionando perfeitamente.</p>
            </div>
            <div class="footer">
              <p>Este é um email de teste automático do R6Tube.</p>
            </div>
          </div>
        </body>
        </html>
      `
      : `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#ffffff; font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; padding:40px 20px;">
<tr>
<td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border-radius:16px;">

<!-- Header -->
<tr>
<td align="center" style="background-color:#87ceeb; padding:40px 30px; border-radius:16px 16px 0 0;">
<h1 style="margin:0; font-size:38px; color:#1a5276; font-weight:bold;">R6Tube Player</h1>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:15px;">
<tr>
<td style="background-color:#ffd700; padding:12px 28px; border-radius:50px;">
<span style="color:#5d4e1d; font-size:15px; font-weight:bold;">🎉 Bem-vindo à nossa plataforma!</span>
</td>
</tr>
</table>
</td>
</tr>

<!-- Divider -->
<tr>
<td style="height:4px; background-color:#ffd700;"></td>
</tr>

<!-- Body -->
<tr>
<td style="padding:40px 30px; background-color:#e8f4f8;">

<h2 style="margin:0 0 8px 0; text-align:center; color:#1a5276; font-size:24px;">Sua conta foi criada com sucesso!</h2>
<p style="margin:0 0 30px 0; text-align:center; color:#5d6d7e; font-size:15px;">Estamos muito felizes em tê-lo conosco. Abaixo estão suas credenciais de acesso.</p>

<!-- Credentials Box -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border:2px solid #a8d8ea; border-radius:12px; margin-bottom:25px;">
<tr>
<td align="center" style="padding:20px 20px 10px 20px;">
<span style="font-size:24px;">🔐</span>
<h3 style="margin:10px 0 0 0; color:#1a5276; font-size:17px; font-weight:bold;">Suas Credenciais de Acesso</h3>
</td>
</tr>
<tr>
<td style="padding:10px 20px 20px 20px;">

<!-- Email Field -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8f9fa; border-left:5px solid #ffd700; border-radius:8px; margin-bottom:15px;">
<tr>
<td style="padding:15px 20px;">
<p style="margin:0 0 5px 0; color:#7f8c8d; font-size:11px; text-transform:uppercase; letter-spacing:1px; font-weight:bold;">📧 Seu Email</p>
<p style="margin:0; color:#1a5276; font-size:16px; font-weight:bold;">${email}</p>
</td>
</tr>
</table>

<!-- Password Field -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8f9fa; border-left:5px solid #ffd700; border-radius:8px;">
<tr>
<td style="padding:15px 20px;">
<p style="margin:0 0 5px 0; color:#7f8c8d; font-size:11px; text-transform:uppercase; letter-spacing:1px; font-weight:bold;">🔑 Sua Senha</p>
<p style="margin:0; color:#1a5276; font-size:16px; font-weight:bold;">${password}</p>
</td>
</tr>
</table>

</td>
</tr>
</table>

<!-- Highlight Box -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fff9e6; border:2px dashed #ffd700; border-radius:12px; margin-bottom:25px;">
<tr>
<td align="center" style="padding:15px 20px;">
<p style="margin:0; color:#5d4e1d; font-size:14px;">✨ Guarde suas credenciais em um lugar seguro!</p>
</td>
</tr>
</table>

<!-- Warning -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#d4edda; border-left:5px solid #28a745; border-radius:8px; margin-bottom:30px;">
<tr>
<td style="padding:15px 20px;">
<p style="margin:0; color:#155724; font-size:14px; line-height:1.6;"><strong>💡 Dica de Segurança:</strong> Recomendamos que você altere sua senha após o primeiro login.</p>
</td>
</tr>
</table>

<!-- Button -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr>
<td align="center" style="padding:10px 0;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0">
<tr>
<td style="background-color:#ffd700; border-radius:50px;">
<a href="${Deno.env.get("SITE_URL") || "https://r6tube.lovable.app"}/auth" style="display:inline-block; padding:16px 40px; color:#5d4e1d; font-size:16px; font-weight:bold; text-decoration:none;">🚀 Acessar Minha Conta</a>
</td>
</tr>
</table>
</td>
</tr>
</table>

<p style="margin:25px 0 0 0; text-align:center; color:#7f8c8d; font-size:13px;">Precisa de ajuda? Entre em contato com nosso suporte.</p>

</td>
</tr>

<!-- Footer -->
<tr>
<td align="center" style="padding:25px 30px; background-color:#f8f9fa; border-radius:0 0 16px 16px;">
<p style="margin:0 0 5px 0; color:#7f8c8d; font-size:13px;"><strong>R6Tube</strong> - Sua plataforma de conteúdo exclusivo</p>
<p style="margin:0; font-size:11px; color:#adb5bd;">Este email foi enviado automaticamente. Por favor, não responda.</p>
</td>
</tr>

</table>
</td>
</tr>
</table>
</body>
</html>`;

    // Send email using Resend
    const { data, error } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: [to],
      subject: subject,
      html: htmlContent,
    });

    if (error) {
      console.error("Resend error:", error);
      return new Response(
        JSON.stringify({ success: false, error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Email sent successfully:", data);

    return new Response(
      JSON.stringify({ success: true, message: "Email enviado com sucesso", data }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error sending email:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
