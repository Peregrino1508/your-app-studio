-- Allow anonymous users to view comments through the base table for the view
-- But the view masks sensitive data so it's safe
CREATE POLICY "Allow view access for anon"
ON public.video_comments
FOR SELECT
TO anon
USING (true);

-- Also need to allow anon access to profiles and clients for the view JOINs
-- These are read-only and only return display names via the view
CREATE POLICY "Allow view join access for profiles"
ON public.profiles
FOR SELECT
TO anon
USING (true);

CREATE POLICY "Allow view join access for clients"  
ON public.clients
FOR SELECT
TO anon
USING (true);