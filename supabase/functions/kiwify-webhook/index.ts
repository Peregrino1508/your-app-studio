import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-kiwify-signature',
};

// Generate a random password
function generatePassword(length = 10): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  console.log('Kiwify webhook received');

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Create admin client
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Parse webhook payload
    const payload = await req.json();
    console.log('Webhook payload:', JSON.stringify(payload, null, 2));

    // Kiwify webhook structure
    // order_status: "paid", "refunded", "waiting_payment", "expired", "chargeback"
    // webhook_event_type: "order_approved", "billet_created", etc.
    // Customer data is in payload.Customer
    const orderStatus = payload.order_status;
    const webhookEventType = payload.webhook_event_type;
    const customer = payload.Customer;

    if (!customer) {
      console.log('No customer data in webhook');
      return new Response(
        JSON.stringify({ success: true, message: 'No customer data' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const customerEmail = customer.email;
    const customerName = customer.full_name || customer.first_name || 'Cliente';

    console.log(`Processing order for: ${customerName} (${customerEmail}), status: ${orderStatus}, event: ${webhookEventType}`);

    // Check if this is an approved order
    // Kiwify sends order_status="paid" OR webhook_event_type="order_approved"
    const isApproved = orderStatus === 'paid' || webhookEventType === 'order_approved';
    
    if (!isApproved) {
      console.log(`Order not approved (status: "${orderStatus}", event: "${webhookEventType}"), skipping user creation`);
      return new Response(
        JSON.stringify({ success: true, message: `Order not approved, skipping user creation` }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    console.log('Order is approved! Creating user...');

    // Check if user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = existingUsers?.users.find(u => u.email === customerEmail);

    if (existingUser) {
      // Check if has client record
      const { data: existingClient } = await supabaseAdmin
        .from('clients')
        .select('id')
        .eq('user_id', existingUser.id)
        .maybeSingle();

      if (existingClient) {
        console.log(`Client already exists for ${customerEmail}`);
        return new Response(
          JSON.stringify({ success: true, message: 'Client already exists', clientId: existingClient.id }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } else {
        // Orphaned user, delete it
        console.log('Found orphaned auth user, deleting:', existingUser.id);
        await supabaseAdmin.auth.admin.deleteUser(existingUser.id);
      }
    }

    // Generate password
    const password = generatePassword(10);

    // Create auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: customerEmail,
      password,
      email_confirm: true,
      user_metadata: {
        is_client: true,
        client_name: customerName,
        source: 'kiwify',
      },
    });

    if (authError) {
      console.error('Error creating auth user:', authError);
      return new Response(
        JSON.stringify({ success: false, error: authError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Auth user created:', authData.user.id);

    // Create client record
    const { data: clientData, error: clientError } = await supabaseAdmin
      .from('clients')
      .insert({
        user_id: authData.user.id,
        name: customerName,
        email: customerEmail,
      })
      .select()
      .single();

    if (clientError) {
      console.error('Error creating client record:', clientError);
      // Delete the auth user if client creation fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to create client record' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Client created:', clientData.id);

    // Send credentials email
    let emailSent = false;
    try {
      const { data: smtpSettings } = await supabaseAdmin
        .from('smtp_settings')
        .select('*')
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (smtpSettings) {
        console.log('Sending credentials email to:', customerEmail);

        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-credentials-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            to: customerEmail,
            email: customerEmail,
            password: password,
          }),
        });

        if (emailResponse.ok) {
          emailSent = true;
          console.log('Credentials email sent successfully');
        } else {
          const errorData = await emailResponse.json();
          console.error('Failed to send email:', errorData);
        }
      } else {
        console.log('SMTP not configured, skipping email');
      }
    } catch (emailErr) {
      console.error('Error sending email:', emailErr);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Client created successfully',
        clientId: clientData.id,
        emailSent,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
