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

    // Use SMTP settings for sender name, but always use Resend's default domain for sending
    const fromName = smtpSettings?.from_name || "R6Tube";
    // IMPORTANT: Resend requires a verified domain. Use onboarding@resend.dev for testing
    // or verify your own domain at https://resend.com/domains
    const fromEmail = "onboarding@resend.dev";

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
          <style>
            body { font-family: Arial, sans-serif; background-color: #1a1a2e; color: #ffffff; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background-color: #16213e; border-radius: 10px; padding: 30px; }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 32px; font-weight: bold; color: #e94560; }
            .content { line-height: 1.6; }
            .success { background-color: #0f3460; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
            .check { font-size: 48px; margin-bottom: 10px; }
            .footer { text-align: center; margin-top: 30px; color: #888; font-size: 12px; }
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
              <p>Se você recebeu este email, significa que o envio de emails está funcionando perfeitamente.</p>
            </div>
            <div class="footer">
              <p>Este é um email de teste automático do R6Tube.</p>
            </div>
          </div>
        </body>
        </html>
      `
      : `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; background-color: #1a1a2e; color: #ffffff; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background-color: #16213e; border-radius: 10px; padding: 30px; }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 32px; font-weight: bold; color: #e94560; }
            .content { line-height: 1.6; }
            .credentials { background-color: #0f3460; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .credential-item { margin: 10px 0; padding: 10px; background-color: #1a1a2e; border-radius: 5px; }
            .credential-label { color: #888; font-size: 12px; text-transform: uppercase; margin-bottom: 5px; }
            .credential-value { font-size: 16px; font-weight: bold; color: #e94560; word-break: break-all; }
            .button { display: inline-block; background-color: #e94560; color: #ffffff; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .warning { background-color: #f39c12; color: #000; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; color: #888; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">R6Tube</div>
            </div>
            <div class="content">
              <h2>🎉 Bem-vindo ao R6Tube!</h2>
              <p>Sua conta foi criada e suas credenciais de acesso estão prontas!</p>
              
              <div class="credentials">
                <h3>Suas Credenciais de Acesso:</h3>
                <div class="credential-item">
                  <div class="credential-label">Email</div>
                  <div class="credential-value">${email}</div>
                </div>
                <div class="credential-item">
                  <div class="credential-label">Senha</div>
                  <div class="credential-value">${password}</div>
                </div>
              </div>
              
              <div class="warning">
                ⚠️ <strong>Importante:</strong> Recomendamos que você altere sua senha após o primeiro login.
              </div>
              
              <p style="text-align: center;">
                <a href="${Deno.env.get("SITE_URL") || "https://r6tube.lovable.app"}/auth" class="button">
                  Acessar Agora
                </a>
              </p>
              
              <p>Se você tiver alguma dúvida, entre em contato conosco.</p>
            </div>
            <div class="footer">
              <p>Este email foi enviado automaticamente pelo R6Tube.</p>
              <p>Por favor, não responda a este email.</p>
            </div>
          </div>
        </body>
        </html>
      `;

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
