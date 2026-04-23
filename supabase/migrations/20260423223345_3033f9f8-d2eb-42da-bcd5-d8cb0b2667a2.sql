ALTER TABLE public.channels DROP CONSTRAINT IF EXISTS channels_visibility_check;

ALTER TABLE public.channels ADD CONSTRAINT channels_visibility_check 
CHECK (visibility IN ('public', 'private', 'both', 'user_specific'));