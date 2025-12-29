-- First, remove duplicate video_views entries keeping only the earliest one
DELETE FROM public.video_views a
USING public.video_views b
WHERE a.id > b.id 
  AND a.video_id = b.video_id 
  AND a.user_id = b.user_id
  AND a.user_id IS NOT NULL;

-- Add unique constraint on video_id and user_id for authenticated users
CREATE UNIQUE INDEX IF NOT EXISTS video_views_video_user_unique 
ON public.video_views (video_id, user_id) 
WHERE user_id IS NOT NULL;