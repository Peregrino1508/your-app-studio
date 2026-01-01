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
      : `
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
            .welcome-badge {
              display: inline-block;
              background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%);
              color: #c44536;
              padding: 8px 20px;
              border-radius: 50px;
              font-size: 14px;
              font-weight: 600;
              margin-bottom: 15px;
            }
            .content { line-height: 1.8; color: #555; }
            .content h2 { color: #2d3748; text-align: center; margin-bottom: 10px; }
            .content > p { text-align: center; color: #718096; }
            .credentials { 
              background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%);
              padding: 25px; 
              border-radius: 16px; 
              margin: 25px 0;
              border: 1px solid #e2e8f0;
            }
            .credentials h3 { 
              color: #2d3748; 
              margin: 0 0 20px 0; 
              font-size: 16px;
              text-align: center;
            }
            .credential-item { 
              margin: 12px 0; 
              padding: 15px 20px; 
              background-color: #ffffff; 
              border-radius: 12px; 
              border-left: 4px solid #e94560;
              box-shadow: 0 2px 8px rgba(0,0,0,0.05);
            }
            .credential-label { 
              color: #a0aec0; 
              font-size: 11px; 
              text-transform: uppercase; 
              letter-spacing: 1px;
              margin-bottom: 5px; 
              font-weight: 600;
            }
            .credential-value { 
              font-size: 18px; 
              font-weight: bold; 
              color: #e94560; 
              word-break: break-all; 
            }
            .button { 
              display: inline-block; 
              background: linear-gradient(135deg, #e94560 0%, #ff6b8a 100%);
              color: #ffffff !important; 
              padding: 16px 40px; 
              text-decoration: none; 
              border-radius: 50px; 
              font-weight: bold; 
              font-size: 16px;
              margin: 25px 0; 
              box-shadow: 0 10px 30px rgba(233, 69, 96, 0.3);
              transition: transform 0.2s;
            }
            .button:hover { transform: translateY(-2px); }
            .warning { 
              background: linear-gradient(135deg, #fff9db 0%, #ffeaa7 100%);
              color: #744210; 
              padding: 18px 20px; 
              border-radius: 12px; 
              margin: 25px 0;
              border-left: 4px solid #f6ad55;
              font-size: 14px;
            }
            .warning strong { color: #c05621; }
            .footer { 
              text-align: center; 
              margin-top: 30px; 
              color: #a0aec0; 
              font-size: 13px; 
              border-top: 1px solid #e2e8f0;
              padding-top: 20px;
            }
            .emoji { font-size: 24px; margin-right: 8px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">R6Tube</div>
              <div class="welcome-badge">🎉 Bem-vindo!</div>
            </div>
            <div class="content">
              <h2>Sua conta foi criada com sucesso!</h2>
              <p>Suas credenciais de acesso estão prontas para uso.</p>
              
              <div class="credentials">
                <h3>📧 Suas Credenciais de Acesso</h3>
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
                <span class="emoji">⚠️</span>
                <strong>Importante:</strong> Recomendamos que você altere sua senha após o primeiro login para maior segurança.
              </div>
              
              <p style="text-align: center;">
                <a href="${Deno.env.get("SITE_URL") || "https://r6tube.lovable.app"}/auth" class="button">
                  🚀 Acessar Agora
                </a>
              </p>
              
              <p style="text-align: center; color: #718096; font-size: 14px;">Se você tiver alguma dúvida, entre em contato conosco.</p>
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
