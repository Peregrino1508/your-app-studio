-- Re-add unique constraint for user_id + video_id (only one view per user per video)
-- First, clean up duplicate views keeping only the first one
DELETE FROM public.video_views a
USING public.video_views b
WHERE a.id > b.id 
  AND a.video_id = b.video_id 
  AND a.user_id = b.user_id
  AND a.user_id IS NOT NULL;

-- Add unique constraint (only for logged in users)
CREATE UNIQUE INDEX idx_video_views_unique_user_video 
ON public.video_views (video_id, user_id) 
WHERE user_id IS NOT NULL;

-- Update the trigger to only increment if it's a new unique view
-- Drop existing triggers first
DROP TRIGGER IF EXISTS on_video_view_inserted ON public.video_views;
DROP TRIGGER IF EXISTS increment_video_view_count ON public.video_views;

-- Create updated function that handles conflicts
CREATE OR REPLACE FUNCTION public.increment_view_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.videos SET view_count = view_count + 1 WHERE id = NEW.video_id;
    RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_video_view_inserted
AFTER INSERT ON public.video_views
FOR EACH ROW EXECUTE FUNCTION public.increment_view_count();

-- Recalculate view_count based on unique views per user
UPDATE public.videos v
SET view_count = (
    SELECT COUNT(DISTINCT COALESCE(user_id::text, id::text))
    FROM public.video_views
    WHERE video_id = v.id
);