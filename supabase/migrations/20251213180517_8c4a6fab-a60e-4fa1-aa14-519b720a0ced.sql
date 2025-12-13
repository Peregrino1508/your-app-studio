-- Add unique constraints to video_views table for proper upsert functionality
-- First, remove duplicate entries keeping only the first one for each combination

-- Remove duplicates for user_id + video_id (keeping the oldest)
DELETE FROM public.video_views a
USING public.video_views b
WHERE a.id > b.id 
  AND a.video_id = b.video_id 
  AND a.user_id = b.user_id 
  AND a.user_id IS NOT NULL;

-- Remove duplicates for session_id + video_id (keeping the oldest)
DELETE FROM public.video_views a
USING public.video_views b
WHERE a.id > b.id 
  AND a.video_id = b.video_id 
  AND a.session_id = b.session_id 
  AND a.session_id IS NOT NULL;

-- Create unique constraint for user views
CREATE UNIQUE INDEX idx_video_views_user_unique 
ON public.video_views (video_id, user_id) 
WHERE user_id IS NOT NULL;

-- Create unique constraint for session views
CREATE UNIQUE INDEX idx_video_views_session_unique 
ON public.video_views (video_id, session_id) 
WHERE session_id IS NOT NULL;

-- Also add unique constraint to video_reactions to prevent duplicate reactions
-- First remove any duplicates
DELETE FROM public.video_reactions a
USING public.video_reactions b
WHERE a.id > b.id 
  AND a.video_id = b.video_id 
  AND a.user_id = b.user_id;

-- Create unique constraint for reactions
CREATE UNIQUE INDEX idx_video_reactions_unique 
ON public.video_reactions (video_id, user_id);