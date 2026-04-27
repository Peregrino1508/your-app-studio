-- Add access_mode column to mp_plans
ALTER TABLE public.mp_plans
ADD COLUMN IF NOT EXISTS access_mode text NOT NULL DEFAULT 'public_only'
CHECK (access_mode IN ('public_only', 'private_only', 'both'));

-- Set defaults per tier
UPDATE public.mp_plans SET access_mode = 'public_only' WHERE tier = 'basic';
UPDATE public.mp_plans SET access_mode = 'private_only' WHERE tier = 'intermediate';
UPDATE public.mp_plans SET access_mode = 'both' WHERE tier = 'master';

-- Drop the now-unused plan/channel mapping table
DROP TABLE IF EXISTS public.mp_plan_channels;