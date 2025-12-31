-- Create trigger to increment view_count when a new view is inserted
CREATE TRIGGER increment_video_view_count
AFTER INSERT ON public.video_views
FOR EACH ROW
EXECUTE FUNCTION public.increment_view_count();