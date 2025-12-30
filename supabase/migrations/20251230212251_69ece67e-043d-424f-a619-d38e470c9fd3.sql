-- ROLLBACK: Remove the overly permissive policies
DROP POLICY IF EXISTS "Allow view join access for profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow view join access for clients" ON public.clients;
DROP POLICY IF EXISTS "Allow view access for anon" ON public.video_comments;

-- Drop the old view
DROP VIEW IF EXISTS public.video_comments_with_author;

-- Create a secure function that returns comments with author names
-- This function bypasses RLS but only returns safe, non-sensitive data
CREATE OR REPLACE FUNCTION public.get_video_comments(p_video_id uuid)
RETURNS TABLE (
    id uuid,
    video_id uuid,
    content text,
    created_at timestamptz,
    updated_at timestamptz,
    is_owner boolean,
    author_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT 
        vc.id,
        vc.video_id,
        vc.content,
        vc.created_at,
        vc.updated_at,
        (auth.uid() = vc.user_id) as is_owner,
        COALESCE(
            p.first_name || ' ' || LEFT(COALESCE(p.last_name, ''), 1) || '.',
            SPLIT_PART(c.name, ' ', 1),
            'Usuário'
        ) as author_name
    FROM public.video_comments vc
    LEFT JOIN public.profiles p ON p.user_id = vc.user_id
    LEFT JOIN public.clients c ON c.user_id = vc.user_id
    WHERE vc.video_id = p_video_id
    ORDER BY vc.created_at DESC;
$$;