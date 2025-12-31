-- Add visibility column to videos table to allow per-video visibility override
ALTER TABLE public.videos 
ADD COLUMN visibility text NOT NULL DEFAULT 'channel';

-- Add comment explaining the column
COMMENT ON COLUMN public.videos.visibility IS 'Video visibility: channel (follows channel), public, or private';