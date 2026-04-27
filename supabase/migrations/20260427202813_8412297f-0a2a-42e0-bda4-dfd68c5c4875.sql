DROP POLICY IF EXISTS "Public settings are viewable" ON public.app_settings;
CREATE POLICY "Public settings are viewable"
ON public.app_settings
FOR SELECT
USING (key = ANY (ARRAY['platform_name','platform_logo','platform_description','platform_banner','platform_banners','banner_interval_seconds','banner_effect']));