-- Drop the previous view with security issues
DROP VIEW IF EXISTS public.video_comments_with_author;

-- Create the view without SECURITY DEFINER (it will inherit the caller's permissions)
-- This is the secure approach - RLS on the base table will be respected
CREATE VIEW public.video_comments_with_author 
WITH (security_invoker = true)
AS
SELECT 
    vc.id,
    vc.video_id,
    vc.content,
    vc.created_at,
    vc.updated_at,
    -- Only expose user_id to the owner of the comment (for edit/delete permissions)
    CASE 
        WHEN auth.uid() = vc.user_id THEN vc.user_id 
        ELSE NULL 
    END as user_id,
    -- Check if current user owns this comment
    (auth.uid() = vc.user_id) as is_owner,
    -- Get display name from profiles table or clients table
    COALESCE(
        p.first_name || ' ' || LEFT(p.last_name, 1) || '.',
        c.name,
        'Usuário'
    ) as author_name
FROM public.video_comments vc
LEFT JOIN public.profiles p ON p.user_id = vc.user_id
LEFT JOIN public.clients c ON c.user_id = vc.user_id;

-- Grant access to the view
GRANT SELECT ON public.video_comments_with_author TO authenticated, anon;