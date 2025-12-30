-- 1. Fix video_comments: Remove the anon policy since we want to use the secure view
DROP POLICY IF EXISTS "Anon can view comments through secure view" ON public.video_comments;

-- Keep only authenticated users accessing the table directly
-- The view handles public access with masked data

-- 2. Improve video_views INSERT policy to prevent manipulation
-- Drop the existing insert policy
DROP POLICY IF EXISTS "Authenticated users can insert their own views" ON public.video_views;

-- Create a more restrictive INSERT policy that validates the user is inserting their own ID
CREATE POLICY "Users can only insert their own view records"
ON public.video_views
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = user_id 
    AND user_id IS NOT NULL
);

-- 3. Restrict user_roles visibility - users shouldn't see their role directly
-- This information should be checked via the has_role function instead
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;

-- Create a security definer function to check current user's role without exposing the table
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Only admins can view the user_roles table directly
-- Regular users use the has_role() function or get_current_user_role() function