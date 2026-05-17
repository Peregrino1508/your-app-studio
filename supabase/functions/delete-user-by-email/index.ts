import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
    // Create admin client with service role key
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Create regular client to verify the requesting user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Get the requesting user
    const { data: { user: requestingUser }, error: userError } = await supabase.auth.getUser();
    if (userError || !requestingUser) {
      console.error('Auth error:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check requester role: admin (any user) or subadmin (only their users)
    const { data: roles } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', requestingUser.id)
      .in('role', ['admin', 'subadmin']);

    const isAdmin = !!roles?.some(r => r.role === 'admin');
    const isSubadmin = !!roles?.some(r => r.role === 'subadmin');

    if (!isAdmin && !isSubadmin) {
      return new Response(
        JSON.stringify({ error: 'Only admins can delete users' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body - accept either email OR userId
    const { email, userId } = await req.json();

    if (!email && !userId) {
      return new Response(
        JSON.stringify({ error: 'Email or userId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let userIdToDelete = userId;
    let userEmail = email;

    // If only email provided, find the user by email
    if (email && !userId) {
      console.log('Looking for user with email:', email);
      const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      
      if (listError) {
        console.error('Error listing users:', listError);
        return new Response(
          JSON.stringify({ error: 'Could not list users' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const userToDelete = users.users.find(u => u.email === email);
      
      if (!userToDelete) {
        return new Response(
          JSON.stringify({ error: 'User not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      userIdToDelete = userToDelete.id;
    }

    // If requester is subadmin (not admin), ensure target belongs to them
    if (!isAdmin && isSubadmin) {
      const { data: targetStatus } = await supabaseAdmin
        .from('user_status')
        .select('created_by_admin')
        .eq('user_id', userIdToDelete)
        .maybeSingle();
      if (!targetStatus || targetStatus.created_by_admin !== requestingUser.id) {
        return new Response(
          JSON.stringify({ error: 'Subadmins can only delete their own users' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    console.log('Deleting user with ID:', userIdToDelete);

    // Delete all related data in order (respecting foreign keys)
    
    // 1. Delete video_comments
    const { error: commentsError } = await supabaseAdmin
      .from('video_comments')
      .delete()
      .eq('user_id', userIdToDelete);
    if (commentsError) console.error('Error deleting comments:', commentsError);
    else console.log('Deleted video_comments');

    // 2. Delete video_reactions
    const { error: reactionsError } = await supabaseAdmin
      .from('video_reactions')
      .delete()
      .eq('user_id', userIdToDelete);
    if (reactionsError) console.error('Error deleting reactions:', reactionsError);
    else console.log('Deleted video_reactions');

    // 3. Delete video_views
    const { error: viewsError } = await supabaseAdmin
      .from('video_views')
      .delete()
      .eq('user_id', userIdToDelete);
    if (viewsError) console.error('Error deleting views:', viewsError);
    else console.log('Deleted video_views');

    // 4. Delete channel_subscriptions
    const { error: subsError } = await supabaseAdmin
      .from('channel_subscriptions')
      .delete()
      .eq('user_id', userIdToDelete);
    if (subsError) console.error('Error deleting subscriptions:', subsError);
    else console.log('Deleted channel_subscriptions');

    // 5. Delete client_channels (for clients)
    const { data: clientData } = await supabaseAdmin
      .from('clients')
      .select('id')
      .eq('user_id', userIdToDelete)
      .maybeSingle();
    
    if (clientData) {
      const { error: clientChannelsError } = await supabaseAdmin
        .from('client_channels')
        .delete()
        .eq('client_id', clientData.id);
      if (clientChannelsError) console.error('Error deleting client_channels:', clientChannelsError);
      else console.log('Deleted client_channels');

      // Update videos to remove client_id reference
      const { error: videosUpdateError } = await supabaseAdmin
        .from('videos')
        .update({ client_id: null })
        .eq('client_id', clientData.id);
      if (videosUpdateError) console.error('Error updating videos:', videosUpdateError);
      else console.log('Updated videos to remove client reference');
    }

    // 6. Clear created_by references in clients table (for admins who created clients)
    const { error: clientsCreatedByError } = await supabaseAdmin
      .from('clients')
      .update({ created_by: null })
      .eq('created_by', userIdToDelete);
    if (clientsCreatedByError) console.error('Error clearing clients created_by:', clientsCreatedByError);
    else console.log('Cleared clients created_by references');

    // 7. Clear created_by references in channels table
    const { error: channelsCreatedByError } = await supabaseAdmin
      .from('channels')
      .update({ created_by: null })
      .eq('created_by', userIdToDelete);
    if (channelsCreatedByError) console.error('Error clearing channels created_by:', channelsCreatedByError);
    else console.log('Cleared channels created_by references');

    // 8. Clear created_by references in videos table
    const { error: videosCreatedByError } = await supabaseAdmin
      .from('videos')
      .update({ created_by: null })
      .eq('created_by', userIdToDelete);
    if (videosCreatedByError) console.error('Error clearing videos created_by:', videosCreatedByError);
    else console.log('Cleared videos created_by references');

    // 9. Clear created_by references in series table
    const { error: seriesCreatedByError } = await supabaseAdmin
      .from('series')
      .update({ created_by: null })
      .eq('created_by', userIdToDelete);
    if (seriesCreatedByError) console.error('Error clearing series created_by:', seriesCreatedByError);
    else console.log('Cleared series created_by references');

    // 10. Delete clients record
    const { error: clientsError } = await supabaseAdmin
      .from('clients')
      .delete()
      .eq('user_id', userIdToDelete);
    if (clientsError) console.error('Error deleting clients:', clientsError);
    else console.log('Deleted clients');

    // 11. Delete user_status
    const { error: statusError } = await supabaseAdmin
      .from('user_status')
      .delete()
      .eq('user_id', userIdToDelete);
    if (statusError) console.error('Error deleting user_status:', statusError);
    else console.log('Deleted user_status');

    // 12. Delete profiles
    const { error: profilesError } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('user_id', userIdToDelete);
    if (profilesError) console.error('Error deleting profiles:', profilesError);
    else console.log('Deleted profiles');

    // 13. Delete user_roles (if any)
    const { error: rolesError } = await supabaseAdmin
      .from('user_roles')
      .delete()
      .eq('user_id', userIdToDelete);
    if (rolesError) console.error('Error deleting user_roles:', rolesError);
    else console.log('Deleted user_roles');

    // 14. Finally, delete the auth user (treat "user not found" as success — orphaned data cleanup)
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userIdToDelete);

    if (deleteError && (deleteError as any).code !== 'user_not_found' && (deleteError as any).status !== 404) {
      console.error('Error deleting auth user:', deleteError);
      return new Response(
        JSON.stringify({ error: 'Failed to delete user: ' + deleteError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (deleteError) {
      console.log('Auth user already removed; cleaned up orphaned data for:', userIdToDelete);
    }

    console.log('User deleted successfully:', userIdToDelete);

    return new Response(
      JSON.stringify({ success: true, message: `User deleted successfully` }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
