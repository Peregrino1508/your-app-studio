-- Drop existing policies on video_views
DROP POLICY IF EXISTS "Authenticated users insert own views" ON public.video_views;
DROP POLICY IF EXISTS "Users can view their own views" ON public.video_views;
DROP POLICY IF EXISTS "Admins can view all views" ON public.video_views;

-- Recreate INSERT policy with explicit user_id validation (PERMISSIVE)
CREATE POLICY "Users can insert their own views"
ON public.video_views
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Recreate SELECT policy for users (PERMISSIVE)
CREATE POLICY "Users can view their own views"
ON public.video_views
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Recreate SELECT policy for admins (PERMISSIVE)
CREATE POLICY "Admins can view all views"
ON public.video_views
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));