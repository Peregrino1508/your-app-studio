-- Add category column to videos table
ALTER TABLE public.videos ADD COLUMN category text DEFAULT 'all';

-- Create index for better filtering performance
CREATE INDEX idx_videos_category ON public.videos(category);