-- Update the visibility check constraint to include 'both'
ALTER TABLE public.live_streams DROP CONSTRAINT IF EXISTS live_streams_visibility_check;
ALTER TABLE public.live_streams ADD CONSTRAINT live_streams_visibility_check CHECK (visibility IN ('public', 'private', 'both'));