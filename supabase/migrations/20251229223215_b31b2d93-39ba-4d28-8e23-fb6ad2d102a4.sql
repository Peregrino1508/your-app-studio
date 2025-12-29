-- Drop the permissive INSERT policy
DROP POLICY IF EXISTS "Anyone can insert views" ON public.video_views;

-- Only authenticated users can insert their own views
CREATE POLICY "Authenticated users can insert their own views"
ON public.video_views
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);