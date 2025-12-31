-- Drop the old trigger
DROP TRIGGER IF EXISTS increment_video_view_count ON public.video_views;

-- Recreate the function to handle the case where view already exists
CREATE OR REPLACE FUNCTION public.increment_view_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
    -- Only increment if this is a truly new row (not an ignored duplicate from upsert)
    -- Since we're using ignoreDuplicates, this trigger only fires on actual inserts
    UPDATE public.videos SET view_count = view_count + 1 WHERE id = NEW.video_id;
    RETURN NEW;
END;
$function$;

-- Recreate the trigger
CREATE TRIGGER increment_video_view_count
AFTER INSERT ON public.video_views
FOR EACH ROW
EXECUTE FUNCTION public.increment_view_count();

-- Reset the view_count to match actual unique views
UPDATE public.videos v
SET view_count = (
    SELECT COUNT(*) FROM public.video_views vv WHERE vv.video_id = v.id
);