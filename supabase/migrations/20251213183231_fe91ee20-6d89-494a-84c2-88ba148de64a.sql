-- Remove duplicate trigger so each insert only increments view_count once
DROP TRIGGER IF EXISTS on_video_view_inserted ON public.video_views;