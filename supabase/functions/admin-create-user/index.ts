import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: { user: requester }, error: requesterErr } = await userClient.auth.getUser();
    if (requesterErr || !requester) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: roleData } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', requester.id)
      .in('role', ['admin', 'subadmin']);

    if (!roleData || roleData.length === 0) {
      return new Response(JSON.stringify({ error: 'Only admins can create users' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const {
      email, password, firstName, lastName,
      phone, address, cep, neighborhood, state,
      role,
    } = body;

    const isCallerAdmin = roleData.some((r: any) => r.role === 'admin');
    const wantsSubadmin = role === 'subadmin';
    if (wantsSubadmin && !isCallerAdmin) {
      return new Response(JSON.stringify({ error: 'Only super admins can create subadmins' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!email || !password || !firstName || !lastName) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (password.length < 6) {
      return new Response(JSON.stringify({ error: 'Password must be at least 6 characters' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Create auth user
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { first_name: firstName, last_name: lastName },
    });

    if (createErr || !created.user) {
      const msg = createErr?.message || 'Failed to create user';
      const isDup = msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered');
      return new Response(JSON.stringify({
        error: isDup ? 'Este email já está cadastrado' : msg,
      }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const newUserId = created.user.id;

    // Upsert profile with all the fields
    const { error: profileErr } = await admin
      .from('profiles')
      .upsert({
        user_id: newUserId,
        first_name: firstName,
        last_name: lastName,
        phone: phone || null,
        address: address || null,
        cep: cep || null,
        neighborhood: neighborhood || null,
        state: state ? state.toUpperCase() : null,
      }, { onConflict: 'user_id' });

    if (profileErr) {
      console.error('Profile upsert error:', profileErr);
    }

    // Auto-approve since admin/subadmin is creating; track creator
    const { error: statusErr } = await admin
      .from('user_status')
      .upsert({
        user_id: newUserId,
        status: 'approved',
        approved_at: new Date().toISOString(),
        approved_by: requester.id,
        created_by_admin: requester.id,
      }, { onConflict: 'user_id' });

    if (statusErr) {
      console.error('Status upsert error:', statusErr);
    }

    // Promote to subadmin if requested (caller already validated as admin above)
    if (wantsSubadmin) {
      const { error: roleErr } = await admin
        .from('user_roles')
        .upsert({ user_id: newUserId, role: 'subadmin' }, { onConflict: 'user_id,role' });
      if (roleErr) {
        console.error('Role upsert error:', roleErr);
      }
    }

    return new Response(JSON.stringify({ success: true, user_id: newUserId }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('admin-create-user error:', e);
    return new Response(JSON.stringify({ error: (e as Error).message || 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
