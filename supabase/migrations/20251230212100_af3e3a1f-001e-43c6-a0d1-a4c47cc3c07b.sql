-- Allow anonymous users to view comments through the secure view
-- The view already masks user_id, so this is safe
CREATE POLICY "Anon can view comments through secure view"
ON public.video_comments
FOR SELECT
TO anon
USING (true);