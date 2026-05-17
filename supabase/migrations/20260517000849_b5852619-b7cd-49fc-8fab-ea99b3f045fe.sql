-- Update video visibility policies to account for user_specific_* channel visibilities

DROP POLICY IF EXISTS "Users can view public and mixed videos" ON public.videos;
CREATE POLICY "Users can view public and mixed videos"
ON public.videos
FOR SELECT
USING (
  ((channel_id IS NULL) AND (COALESCE(NULLIF(visibility, 'channel'), 'public') = ANY (ARRAY['public','both'])))
  OR EXISTS (
    SELECT 1 FROM public.channels c
    WHERE c.id = videos.channel_id
      AND (
        COALESCE(NULLIF(videos.visibility, 'channel'), c.visibility, 'public') = ANY (ARRAY['public','both'])
        OR c.visibility = ANY (ARRAY['user_specific_public','user_specific_both'])
      )
  )
);

DROP POLICY IF EXISTS "Users with private access can view private videos" ON public.videos;
CREATE POLICY "Users with private access can view private videos"
ON public.videos
FOR SELECT
TO authenticated
USING (
  (
    (channel_id IS NULL)
    AND (COALESCE(NULLIF(visibility, 'channel'), 'public') = 'private')
    AND (
      EXISTS (SELECT 1 FROM public.user_access_settings uas WHERE uas.user_id = auth.uid() AND uas.access_mode = ANY (ARRAY['private_only','both']))
      OR EXISTS (SELECT 1 FROM public.clients c WHERE c.user_id = auth.uid() AND c.access_mode = ANY (ARRAY['private_only','both']))
    )
  )
  OR EXISTS (
    SELECT 1
    FROM public.channels c
    LEFT JOIN public.user_access_settings uas ON uas.user_id = auth.uid()
    LEFT JOIN public.clients cl ON cl.user_id = auth.uid()
    WHERE c.id = videos.channel_id
      AND (
        COALESCE(NULLIF(videos.visibility, 'channel'), c.visibility) = 'private'
        OR c.visibility = ANY (ARRAY['user_specific_private','user_specific_both'])
      )
      AND (
        uas.access_mode = ANY (ARRAY['private_only','both'])
        OR cl.access_mode = ANY (ARRAY['private_only','both'])
      )
  )
);