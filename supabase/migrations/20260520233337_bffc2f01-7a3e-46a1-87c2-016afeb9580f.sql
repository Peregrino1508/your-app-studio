CREATE OR REPLACE FUNCTION public.sync_client_access_mode_from_user_settings()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  UPDATE public.clients
  SET access_mode = NEW.access_mode
  WHERE user_id = NEW.user_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_client_access_mode_from_user_settings_trigger ON public.user_access_settings;

CREATE TRIGGER sync_client_access_mode_from_user_settings_trigger
AFTER INSERT OR UPDATE OF access_mode ON public.user_access_settings
FOR EACH ROW
EXECUTE FUNCTION public.sync_client_access_mode_from_user_settings();

UPDATE public.clients c
SET access_mode = uas.access_mode
FROM public.user_access_settings uas
WHERE uas.user_id = c.user_id
  AND c.access_mode IS DISTINCT FROM uas.access_mode;