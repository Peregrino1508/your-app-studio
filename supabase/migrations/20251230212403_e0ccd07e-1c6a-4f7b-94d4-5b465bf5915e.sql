-- 1. Fix video_reactions: Restrict public access
DROP POLICY IF EXISTS "Anyone can view reactions" ON public.video_reactions;

-- Create a more restrictive policy - only authenticated users can view reactions
CREATE POLICY "Authenticated users can view reactions"
ON public.video_reactions
FOR SELECT
TO authenticated
USING (true);

-- Allow anon to see only aggregated reaction counts (handled by the videos table)

-- 2. Fix video_comments: More restrictive SELECT policy 
DROP POLICY IF EXISTS "Only authenticated users can view comments directly" ON public.video_comments;

-- Comments can be viewed by anyone through the secure get_video_comments function
-- But direct table access should be limited to authenticated users
CREATE POLICY "Comments viewable by authenticated users"
ON public.video_comments
FOR SELECT
TO authenticated
USING (true);

-- 3. Fix app_settings: Create a whitelist of public keys
-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone can view app settings" ON public.app_settings;

-- Create policy that only exposes safe public settings
CREATE POLICY "Public settings are viewable"
ON public.app_settings
FOR SELECT
USING (key IN ('platform_name', 'platform_logo', 'platform_description'));

-- 4. Fix video_views: Ensure INSERT validates properly and add policy to prevent null user_id abuse
DROP POLICY IF EXISTS "Users can only insert their own view records" ON public.video_views;

-- Only authenticated users can insert views with their own user_id
CREATE POLICY "Authenticated users insert own views"
ON public.video_views
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() IS NOT NULL 
    AND user_id = auth.uid()
);