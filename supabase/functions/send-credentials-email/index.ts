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
            @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
            
            body { 
              font-family: 'Poppins', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
              background: linear-gradient(180deg, #a8d8ea 0%, #d4e8f2 50%, #ffffff 100%);
              color: #333333; 
              padding: 40px 20px; 
              margin: 0;
              min-height: 100vh;
            }
            .container { 
              max-width: 600px; 
              margin: 0 auto; 
              background-color: #ffffff; 
              border-radius: 24px; 
              padding: 0;
              box-shadow: 0 25px 80px rgba(168, 216, 234, 0.4), 0 10px 30px rgba(0,0,0,0.08);
              overflow: hidden;
            }
            .header-banner {
              background: linear-gradient(135deg, #a8d8ea 0%, #87ceeb 50%, #b8e0f0 100%);
              padding: 40px;
              text-align: center;
              position: relative;
            }
            .header-banner::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              bottom: 0;
              background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E") repeat;
              opacity: 0.5;
            }
            .logo { 
              font-size: 42px; 
              font-weight: 700; 
              color: #1a5276;
              position: relative;
              text-shadow: 2px 2px 4px rgba(0,0,0,0.1);
              letter-spacing: -1px;
            }
            .welcome-badge {
              display: inline-block;
              background: linear-gradient(135deg, #ffd700 0%, #ffb347 100%);
              color: #5d4e1d;
              padding: 12px 28px;
              border-radius: 50px;
              font-size: 15px;
              font-weight: 600;
              margin-top: 15px;
              position: relative;
              box-shadow: 0 6px 20px rgba(255, 215, 0, 0.4);
              letter-spacing: 0.5px;
            }
            .body-content {
              padding: 40px;
              background: linear-gradient(180deg, #a8d8ea 0%, #d4f0fa 25%, #fff9e6 50%, #ffefc2 75%, #ffd700 100%);
              background-size: 100% 100%;
              border-radius: 0 0 24px 24px;
            }
            .content { line-height: 1.8; color: #555; }
            .content h2 { 
              color: #1a5276; 
              text-align: center; 
              margin-bottom: 8px;
              font-size: 26px;
              font-weight: 700;
            }
            .content > p { 
              text-align: center; 
              color: #5d6d7e; 
              font-size: 15px;
            }
            .credentials { 
              background: linear-gradient(135deg, #f8fbfd 0%, #e8f4f8 100%);
              padding: 30px; 
              border-radius: 20px; 
              margin: 30px 0;
              border: 2px solid #a8d8ea;
              position: relative;
            }
            .credentials::before {
              content: '🔐';
              position: absolute;
              top: -18px;
              left: 50%;
              transform: translateX(-50%);
              background: #ffffff;
              padding: 8px 16px;
              border-radius: 50px;
              font-size: 20px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            }
            .credentials h3 { 
              color: #1a5276; 
              margin: 10px 0 25px 0; 
              font-size: 17px;
              text-align: center;
              font-weight: 600;
            }
            .credential-item { 
              margin: 15px 0; 
              padding: 20px 24px; 
              background-color: #ffffff; 
              border-radius: 16px; 
              border-left: 5px solid #ffd700;
              box-shadow: 0 4px 15px rgba(0,0,0,0.06);
            }
            .credential-label { 
              color: #7f8c8d; 
              font-size: 12px; 
              text-transform: uppercase; 
              letter-spacing: 1.5px;
              margin-bottom: 8px; 
              font-weight: 600;
            }
            .credential-value { 
              font-size: 18px; 
              font-weight: 700; 
              color: #1a5276; 
              word-break: break-all; 
            }
            .button-container {
              text-align: center;
              margin: 35px 0;
            }
            .button { 
              display: inline-block; 
              background: linear-gradient(135deg, #ffd700 0%, #ffc107 50%, #ffb347 100%);
              color: #5d4e1d !important; 
              padding: 18px 50px; 
              text-decoration: none; 
              border-radius: 50px; 
              font-weight: 700; 
              font-size: 17px;
              box-shadow: 0 10px 35px rgba(255, 215, 0, 0.4), 0 4px 15px rgba(0,0,0,0.1);
              transition: all 0.3s ease;
              letter-spacing: 0.5px;
            }
            .button:hover { 
              transform: translateY(-3px); 
              box-shadow: 0 15px 45px rgba(255, 215, 0, 0.5);
            }
            .warning { 
              background: linear-gradient(135deg, #e8f8f5 0%, #d5f4e6 100%);
              color: #1e8449; 
              padding: 20px 24px; 
              border-radius: 16px; 
              margin: 30px 0;
              border-left: 5px solid #2ecc71;
              font-size: 14px;
              line-height: 1.7;
            }
            .warning strong { color: #145a32; }
            .divider {
              height: 4px;
              background: linear-gradient(90deg, #a8d8ea, #ffd700, #a8d8ea);
              margin: 0;
              border: none;
            }
            .footer { 
              text-align: center; 
              padding: 25px 40px;
              background: linear-gradient(135deg, #f8fbfd 0%, #e8f4f8 100%);
              color: #7f8c8d; 
              font-size: 13px; 
            }
            .footer p { margin: 5px 0; }
            .social-icons {
              margin: 15px 0;
            }
            .social-icons span {
              display: inline-block;
              width: 36px;
              height: 36px;
              background: linear-gradient(135deg, #a8d8ea 0%, #87ceeb 100%);
              border-radius: 50%;
              margin: 0 5px;
              line-height: 36px;
              font-size: 16px;
            }
            .highlight-box {
              background: linear-gradient(135deg, #fff9e6 0%, #fff3cd 100%);
              border: 2px dashed #ffd700;
              border-radius: 16px;
              padding: 20px;
              text-align: center;
              margin-bottom: 25px;
            }
            .highlight-box p {
              margin: 0;
              color: #5d4e1d;
              font-weight: 500;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header-banner">
              <div class="logo">R6Tube</div>
              <div class="welcome-badge">🎉 Bem-vindo à nossa plataforma!</div>
            </div>
            
            <div class="divider"></div>
            
            <div class="body-content">
              <div class="content">
                <h2>Sua conta foi criada com sucesso!</h2>
                <p>Estamos muito felizes em tê-lo conosco. Abaixo estão suas credenciais de acesso.</p>
                
                <div class="credentials">
                  <h3>Suas Credenciais de Acesso</h3>
                  <div class="credential-item">
                    <div class="credential-label">📧 Seu Email</div>
                    <div class="credential-value">${email}</div>
                  </div>
                  <div class="credential-item">
                    <div class="credential-label">🔑 Sua Senha</div>
                    <div class="credential-value">${password}</div>
                  </div>
                </div>
                
                <div class="highlight-box">
                  <p>✨ Guarde suas credenciais em um lugar seguro!</p>
                </div>
                
                <div class="warning">
                  <strong>💡 Dica de Segurança:</strong> Recomendamos que você altere sua senha após o primeiro login para garantir maior proteção à sua conta.
                </div>
                
                <div class="button-container">
                  <a href="${Deno.env.get("SITE_URL") || "https://r6tube.lovable.app"}/auth" class="button">
                    🚀 Acessar Minha Conta
                  </a>
                </div>
                
                <p style="text-align: center; color: #7f8c8d; font-size: 14px;">Precisa de ajuda? Entre em contato com nosso suporte.</p>
              </div>
            </div>
            
            <div class="footer">
              <div class="social-icons">
                <span>📺</span>
                <span>💬</span>
                <span>📱</span>
              </div>
              <p><strong>R6Tube</strong> - Sua plataforma de conteúdo exclusivo</p>
              <p style="font-size: 11px; color: #a0aec0;">Este email foi enviado automaticamente. Por favor, não responda.</p>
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
