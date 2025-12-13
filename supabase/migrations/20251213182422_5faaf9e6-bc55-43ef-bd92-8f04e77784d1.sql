-- Allow multiple views per user and enable counter updates
ALTER TABLE public.video_views DROP CONSTRAINT IF EXISTS video_views_video_id_user_id_key;

CREATE TRIGGER increment_video_view_count
AFTER INSERT ON public.video_views
FOR EACH ROW
EXECUTE FUNCTION public.increment_view_count();