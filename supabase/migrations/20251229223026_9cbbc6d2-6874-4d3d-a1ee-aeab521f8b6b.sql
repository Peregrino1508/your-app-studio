-- Fix video_views RLS - users should only see their own viewing history
DROP POLICY IF EXISTS "Anyone can view views" ON public.video_views;

-- Users can only see their own viewing history
CREATE POLICY "Users can view their own views"
ON public.video_views
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all views for analytics
CREATE POLICY "Admins can view all views"
ON public.video_views
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));