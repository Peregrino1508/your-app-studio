-- Add unique constraint for video_id + user_id to allow upsert
ALTER TABLE public.video_views 
ADD CONSTRAINT video_views_video_id_user_id_unique 
UNIQUE (video_id, user_id);