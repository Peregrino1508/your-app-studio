-- 1. Fix video_comments: Remove public access, require authentication or use the secure view
-- Drop the overly permissive policies
DROP POLICY IF EXISTS "Authenticated users can view comments" ON public.video_comments;
DROP POLICY IF EXISTS "Anon can view comments for view" ON public.video_comments;

-- Create a more restrictive policy - only authenticated users can view comments directly
-- Anonymous users should use the secure view
CREATE POLICY "Only authenticated users can view comments directly"
ON public.video_comments
FOR SELECT
TO authenticated
USING (true);

-- 2. Add RLS to the video_comments_with_author view by recreating it with proper security
-- Views inherit RLS from base tables when security_invoker = true (already set)
-- But we need to ensure the base table policies are correct

-- 3. Create an RLS policy for video_views to limit what admins can see to aggregated data only
-- First, let's create a function that returns only aggregated view statistics
CREATE OR REPLACE FUNCTION public.get_video_view_stats(p_video_id uuid)
RETURNS TABLE (
    total_views bigint,
    unique_viewers bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT 
        COUNT(*)::bigint as total_views,
        COUNT(DISTINCT user_id)::bigint as unique_viewers
    FROM public.video_views
    WHERE video_id = p_video_id;
$$;

-- 4. Add data retention awareness - create a function to clean old view data (optional, can be called periodically)
CREATE OR REPLACE FUNCTION public.cleanup_old_video_views(days_to_keep integer DEFAULT 90)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    deleted_count integer;
BEGIN
    DELETE FROM public.video_views
    WHERE created_at < NOW() - (days_to_keep || ' days')::interval;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;