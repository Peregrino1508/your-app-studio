
ALTER TABLE public.user_access_settings DROP CONSTRAINT IF EXISTS valid_access_mode;
ALTER TABLE public.user_access_settings ADD CONSTRAINT valid_access_mode
  CHECK (access_mode = ANY (ARRAY['both'::text, 'private_only'::text, 'public_only'::text, 'specific_only'::text]));

ALTER TABLE public.clients DROP CONSTRAINT IF EXISTS valid_access_mode;
ALTER TABLE public.clients ADD CONSTRAINT valid_access_mode
  CHECK (access_mode = ANY (ARRAY['both'::text, 'private_only'::text, 'public_only'::text, 'specific_only'::text]));
