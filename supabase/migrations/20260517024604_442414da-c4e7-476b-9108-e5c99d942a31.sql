
-- 1. Add owner_id column
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS owner_id uuid;

-- 2. Replace unique constraint on key with (key, owner_id)
ALTER TABLE public.app_settings DROP CONSTRAINT IF EXISTS app_settings_key_key;
DROP INDEX IF EXISTS app_settings_key_owner_uniq;
CREATE UNIQUE INDEX app_settings_key_owner_uniq
  ON public.app_settings (key, COALESCE(owner_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- 3. Backfill branding rows to the admin owner
UPDATE public.app_settings
SET owner_id = (SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role ORDER BY user_id LIMIT 1)
WHERE owner_id IS NULL
  AND key = ANY (ARRAY[
    'platform_name','platform_logo','platform_description',
    'platform_banner','platform_banners',
    'banner_interval_seconds','banner_effect'
  ]);

-- 4. Replace public SELECT policy with owner-scoped version
DROP POLICY IF EXISTS "Public settings are viewable" ON public.app_settings;
CREATE POLICY "Branding settings viewable by owner lineage"
  ON public.app_settings FOR SELECT
  USING (
    key = ANY (ARRAY[
      'platform_name','platform_logo','platform_description',
      'platform_banner','platform_banners',
      'banner_interval_seconds','banner_effect'
    ])
    AND owner_id IS NOT DISTINCT FROM public.get_user_owner(auth.uid())
  );

-- 5. Subadmins manage their own branding rows
DROP POLICY IF EXISTS "Subadmins manage own branding settings" ON public.app_settings;
CREATE POLICY "Subadmins manage own branding settings"
  ON public.app_settings FOR ALL
  TO authenticated
  USING (
    public.is_subadmin(auth.uid())
    AND owner_id = auth.uid()
    AND key = ANY (ARRAY[
      'platform_name','platform_logo','platform_description',
      'platform_banner','platform_banners',
      'banner_interval_seconds','banner_effect'
    ])
  )
  WITH CHECK (
    public.is_subadmin(auth.uid())
    AND owner_id = auth.uid()
    AND key = ANY (ARRAY[
      'platform_name','platform_logo','platform_description',
      'platform_banner','platform_banners',
      'banner_interval_seconds','banner_effect'
    ])
  );

-- 6. Allow subadmins to upload/manage their own files in platform-assets bucket
DROP POLICY IF EXISTS "Subadmins can upload platform assets" ON storage.objects;
CREATE POLICY "Subadmins can upload platform assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'platform-assets' AND public.is_subadmin(auth.uid()));

DROP POLICY IF EXISTS "Subadmins can update platform assets" ON storage.objects;
CREATE POLICY "Subadmins can update platform assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'platform-assets' AND public.is_subadmin(auth.uid()));

DROP POLICY IF EXISTS "Subadmins can delete platform assets" ON storage.objects;
CREATE POLICY "Subadmins can delete platform assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'platform-assets' AND public.is_subadmin(auth.uid()));
