DROP POLICY IF EXISTS "Users view videos from owner channels" ON public.videos;

CREATE POLICY "Users view owner public videos by access area"
ON public.videos
FOR SELECT
TO public
USING (
  (
    (channel_id IS NULL AND created_by = public.get_user_owner(auth.uid()))
    OR EXISTS (
      SELECT 1
      FROM public.channels ch
      WHERE ch.id = videos.channel_id
        AND ch.created_by = public.get_user_owner(auth.uid())
    )
  )
  AND NOT (
    COALESCE(
      NULLIF(videos.visibility, 'channel'),
      (SELECT ch.visibility FROM public.channels ch WHERE ch.id = videos.channel_id),
      'public'
    ) = 'user_specific'
  )
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR (
      COALESCE(
        NULLIF(videos.visibility, 'channel'),
        (SELECT ch.visibility FROM public.channels ch WHERE ch.id = videos.channel_id),
        'public'
      ) IN ('public', 'both', 'user_specific_public', 'user_specific_both')
      AND (
        NOT EXISTS (SELECT 1 FROM public.clients c WHERE c.user_id = auth.uid())
        OR EXISTS (
          SELECT 1
          FROM public.clients c
          WHERE c.user_id = auth.uid()
            AND c.access_mode IN ('public_only', 'both')
        )
      )
    )
    OR (
      COALESCE(
        NULLIF(videos.visibility, 'channel'),
        (SELECT ch.visibility FROM public.channels ch WHERE ch.id = videos.channel_id),
        'public'
      ) IN ('private', 'both', 'user_specific_private', 'user_specific_both')
      AND (
        EXISTS (
          SELECT 1
          FROM public.user_access_settings uas
          WHERE uas.user_id = auth.uid()
            AND uas.access_mode IN ('private_only', 'both')
        )
        OR EXISTS (
          SELECT 1
          FROM public.clients c
          WHERE c.user_id = auth.uid()
            AND c.access_mode IN ('private_only', 'both')
        )
      )
    )
  )
);