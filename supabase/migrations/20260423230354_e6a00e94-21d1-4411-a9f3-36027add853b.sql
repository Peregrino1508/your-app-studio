DROP POLICY IF EXISTS "Anyone can view channels" ON public.channels;
DROP POLICY IF EXISTS "Users can view their assigned user-specific channels" ON public.channels;
DROP POLICY IF EXISTS "Anyone can view videos" ON public.videos;
DROP POLICY IF EXISTS "Users can view videos from user-specific channels" ON public.videos;

CREATE POLICY "Admins can view all channels"
ON public.channels
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view public and mixed channels"
ON public.channels
FOR SELECT
TO public
USING (visibility IN ('public', 'both'));

CREATE POLICY "Users can view their assigned channels"
ON public.channels
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.user_channels uc
    WHERE uc.channel_id = channels.id
      AND uc.user_id = auth.uid()
  )
);

CREATE POLICY "Admins can view all videos"
ON public.videos
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view public and mixed videos"
ON public.videos
FOR SELECT
TO public
USING (
  (
    videos.channel_id IS NULL
    AND COALESCE(NULLIF(videos.visibility, 'channel'), 'public') IN ('public', 'both')
  )
  OR EXISTS (
    SELECT 1
    FROM public.channels c
    WHERE c.id = videos.channel_id
      AND COALESCE(NULLIF(videos.visibility, 'channel'), c.visibility, 'public') IN ('public', 'both')
  )
);

CREATE POLICY "Users can view videos from their assigned channels"
ON public.videos
FOR SELECT
TO authenticated
USING (
  videos.channel_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.user_channels uc
    WHERE uc.channel_id = videos.channel_id
      AND uc.user_id = auth.uid()
  )
);