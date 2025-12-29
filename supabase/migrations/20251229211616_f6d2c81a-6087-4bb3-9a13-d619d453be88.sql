-- Add access_mode column to clients table
-- Options: 'both' (default), 'private_only', 'public_only'
ALTER TABLE public.clients
ADD COLUMN access_mode TEXT NOT NULL DEFAULT 'both';

-- Add constraint to ensure valid values
ALTER TABLE public.clients
ADD CONSTRAINT valid_access_mode CHECK (access_mode IN ('both', 'private_only', 'public_only'));