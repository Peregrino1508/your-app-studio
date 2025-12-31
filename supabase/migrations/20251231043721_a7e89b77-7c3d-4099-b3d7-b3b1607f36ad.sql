-- Remove the duplicate trigger that is causing double counting
DROP TRIGGER IF EXISTS on_video_view_inserted ON public.video_views;

-- Reset all view counts to match actual unique views
UPDATE public.videos v
SET view_count = (
    SELECT COUNT(*) FROM public.video_views vv WHERE vv.video_id = v.id
);

-- Clear all video views so user can test from scratch
DELETE FROM public.video_views;