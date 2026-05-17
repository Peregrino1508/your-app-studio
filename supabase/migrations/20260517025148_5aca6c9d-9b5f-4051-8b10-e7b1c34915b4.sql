CREATE OR REPLACE FUNCTION public.get_effective_branding()
RETURNS TABLE(key text, value text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH admin_id AS (
    SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role ORDER BY user_id LIMIT 1
  ),
  branding_keys AS (
    SELECT unnest(ARRAY['platform_name','platform_logo','platform_description','platform_banner','platform_banners','banner_interval_seconds','banner_effect']) AS k
  )
  SELECT bk.k AS key,
    COALESCE(
      (SELECT s.value FROM public.app_settings s WHERE s.key = bk.k AND s.owner_id = auth.uid() LIMIT 1),
      (SELECT s.value FROM public.app_settings s WHERE s.key = bk.k AND s.owner_id = (SELECT user_id FROM admin_id) LIMIT 1)
    ) AS value
  FROM branding_keys bk;
$$;

GRANT EXECUTE ON FUNCTION public.get_effective_branding() TO authenticated, anon;