-- Allow public read of platform_banner (same as platform_name and platform_logo)
DROP POLICY IF EXISTS "Public settings are viewable" ON public.app_settings;

CREATE POLICY "Public settings are viewable"
ON public.app_settings
FOR SELECT
USING (key = ANY (ARRAY['platform_name'::text, 'platform_logo'::text, 'platform_description'::text, 'platform_banner'::text]));

-- Restore the banner value the admin already uploaded
UPDATE public.app_settings
SET value = 'https://fmimvxycgyxyyfqjtekh.supabase.co/storage/v1/object/public/platform-assets/banner-1777320405485.png',
    updated_at = now()
WHERE key = 'platform_banner';