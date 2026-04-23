-- Allow channels to be visible only to specific users
-- The user_channels table already exists and supports multiple users per channel

-- Update RLS policy on channels to allow users to see channels they are specifically assigned to
DROP POLICY IF EXISTS "Users can view their assigned user-specific channels" ON public.channels;

CREATE POLICY "Users can view their assigned user-specific channels"
ON public.channels
FOR SELECT
USING (
  visibility = 'user_specific' 
  AND EXISTS (
    SELECT 1 FROM public.user_channels uc
    WHERE uc.channel_id = channels.id 
      AND uc.user_id = auth.uid()
  )
);

-- Update RLS policy on videos to allow users to see videos from their user-specific channels
DROP POLICY IF EXISTS "Users can view videos from user-specific channels" ON public.videos;

CREATE POLICY "Users can view videos from user-specific channels"
ON public.videos
FOR SELECT
USING (
  channel_id IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM public.channels c
    JOIN public.user_channels uc ON uc.channel_id = c.id
    WHERE c.id = videos.channel_id 
      AND c.visibility = 'user_specific'
      AND uc.user_id = auth.uid()
  )
);