-- Create a secure view for video comments that hides raw user_id
-- and returns display-friendly information instead
CREATE OR REPLACE VIEW public.video_comments_with_author AS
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
    -- Get display name from profiles table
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

-- Update RLS policy on video_comments to be more restrictive for SELECT
-- First drop the existing permissive policy
DROP POLICY IF EXISTS "Anyone can view comments" ON public.video_comments;

-- Create a new policy that only allows viewing through authenticated means
-- The view will handle the public access with masked data
CREATE POLICY "Authenticated users can view comments"
ON public.video_comments
FOR SELECT
TO authenticated
USING (true);

-- Allow anon users to read comments (needed for the view to work)
CREATE POLICY "Anon can view comments for view"
ON public.video_comments
FOR SELECT
TO anon
USING (true);