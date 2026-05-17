
CREATE OR REPLACE FUNCTION public.set_created_by()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.created_by IS NULL THEN
    NEW.created_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS channels_set_created_by ON public.channels;
CREATE TRIGGER channels_set_created_by
BEFORE INSERT ON public.channels
FOR EACH ROW EXECUTE FUNCTION public.set_created_by();

DROP TRIGGER IF EXISTS videos_set_created_by ON public.videos;
CREATE TRIGGER videos_set_created_by
BEFORE INSERT ON public.videos
FOR EACH ROW EXECUTE FUNCTION public.set_created_by();

DROP TRIGGER IF EXISTS series_set_created_by ON public.series;
CREATE TRIGGER series_set_created_by
BEFORE INSERT ON public.series
FOR EACH ROW EXECUTE FUNCTION public.set_created_by();
