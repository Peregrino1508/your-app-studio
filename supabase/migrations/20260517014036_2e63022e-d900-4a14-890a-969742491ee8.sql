-- Step 1: add 'subadmin' to app_role enum (must be done before usage)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'subadmin';

-- Step 2: track who created each user (the admin or subadmin who registered them)
ALTER TABLE public.user_status
  ADD COLUMN IF NOT EXISTS created_by_admin uuid;

CREATE INDEX IF NOT EXISTS idx_user_status_created_by_admin
  ON public.user_status(created_by_admin);