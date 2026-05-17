DROP POLICY IF EXISTS "Users can view public and mixed videos" ON public.videos;
DROP POLICY IF EXISTS "Users with private access can view private videos" ON public.videos;

CREATE POLICY "Users can view public and mixed videos"
ON public.videos
FOR SELECT
TO public
USING (
  (
    channel_id IS NULL
    AND (
      CASE
        WHEN visibility = ANY (ARRAY['both'::text, 'user_specific_both'::text]) THEN 'both'
        WHEN visibility = ANY (ARRAY['private'::text, 'user_specific_private'::text, 'user_specific'::text]) THEN 'private'
        ELSE 'public'
      END
    ) = ANY (ARRAY['public'::text, 'both'::text])
  )
  OR EXISTS (
    SELECT 1
    FROM public.channels c
    WHERE c.id = videos.channel_id
      AND (
        CASE
          WHEN videos.visibility IS NOT NULL AND videos.visibility <> 'channel' THEN
            CASE
              WHEN videos.visibility = ANY (ARRAY['both'::text, 'user_specific_both'::text]) THEN 'both'
              WHEN videos.visibility = ANY (ARRAY['private'::text, 'user_specific_private'::text, 'user_specific'::text]) THEN 'private'
              ELSE 'public'
            END
          ELSE
            CASE
              WHEN c.visibility = ANY (ARRAY['both'::text, 'user_specific_both'::text]) THEN 'both'
              WHEN c.visibility = ANY (ARRAY['private'::text, 'user_specific_private'::text, 'user_specific'::text]) THEN 'private'
              ELSE 'public'
            END
        END
      ) = ANY (ARRAY['public'::text, 'both'::text])
      AND COALESCE(c.visibility, 'public') <> 'user_specific'
  )
);

CREATE POLICY "Users with private access can view private videos"
ON public.videos
FOR SELECT
TO authenticated
USING (
  (
    (
      channel_id IS NULL
      AND (
        CASE
          WHEN visibility = ANY (ARRAY['both'::text, 'user_specific_both'::text]) THEN 'both'
          WHEN visibility = ANY (ARRAY['private'::text, 'user_specific_private'::text, 'user_specific'::text]) THEN 'private'
          ELSE 'public'
        END
      ) = ANY (ARRAY['private'::text, 'both'::text])
    )
    OR EXISTS (
      SELECT 1
      FROM public.channels c
      WHERE c.id = videos.channel_id
        AND (
          CASE
            WHEN videos.visibility IS NOT NULL AND videos.visibility <> 'channel' THEN
              CASE
                WHEN videos.visibility = ANY (ARRAY['both'::text, 'user_specific_both'::text]) THEN 'both'
                WHEN videos.visibility = ANY (ARRAY['private'::text, 'user_specific_private'::text, 'user_specific'::text]) THEN 'private'
                ELSE 'public'
              END
            ELSE
              CASE
                WHEN c.visibility = ANY (ARRAY['both'::text, 'user_specific_both'::text]) THEN 'both'
                WHEN c.visibility = ANY (ARRAY['private'::text, 'user_specific_private'::text, 'user_specific'::text]) THEN 'private'
                ELSE 'public'
              END
          END
        ) = ANY (ARRAY['private'::text, 'both'::text])
        AND COALESCE(c.visibility, 'public') <> 'user_specific'
    )
  )
  AND (
    EXISTS (
      SELECT 1
      FROM public.user_access_settings uas
      WHERE uas.user_id = auth.uid()
        AND uas.access_mode = ANY (ARRAY['private_only'::text, 'both'::text])
    )
    OR EXISTS (
      SELECT 1
      FROM public.clients c
      WHERE c.user_id = auth.uid()
        AND c.access_mode = ANY (ARRAY['private_only'::text, 'both'::text])
    )
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
);