-- Allow users with private access to view private channels
CREATE POLICY "Users with private access can view private channels"
ON public.channels
FOR SELECT
TO authenticated
USING (
  visibility = 'private'
  AND (
    EXISTS (
      SELECT 1 FROM public.user_access_settings uas
      WHERE uas.user_id = auth.uid()
      AND uas.access_mode IN ('private_only', 'both')
    )
    OR EXISTS (
      SELECT 1 FROM public.clients c
      WHERE c.user_id = auth.uid()
      AND c.access_mode IN ('private_only', 'both')
    )
  )
);

-- Allow users with private access to view private videos
CREATE POLICY "Users with private access can view private videos"
ON public.videos
FOR SELECT
TO authenticated
USING (
  (
    videos.channel_id IS NULL
    AND COALESCE(NULLIF(videos.visibility, 'channel'), 'public') = 'private'
    AND (
      EXISTS (
        SELECT 1 FROM public.user_access_settings uas
        WHERE uas.user_id = auth.uid()
        AND uas.access_mode IN ('private_only', 'both')
      )
      OR EXISTS (
        SELECT 1 FROM public.clients c
        WHERE c.user_id = auth.uid()
        AND c.access_mode IN ('private_only', 'both')
      )
    )
  )
  OR EXISTS (
    SELECT 1 FROM public.channels c
    LEFT JOIN public.user_access_settings uas ON uas.user_id = auth.uid()
    LEFT JOIN public.clients cl ON cl.user_id = auth.uid()
    WHERE c.id = videos.channel_id
    AND COALESCE(NULLIF(videos.visibility, 'channel'), c.visibility) = 'private'
    AND (uas.access_mode IN ('private_only', 'both') OR cl.access_mode IN ('private_only', 'both'))
  )
);
