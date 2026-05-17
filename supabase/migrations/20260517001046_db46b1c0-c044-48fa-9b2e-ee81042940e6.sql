DROP POLICY IF EXISTS "Users can view public and mixed channels" ON public.channels;
DROP POLICY IF EXISTS "Users with private access can view private channels" ON public.channels;

CREATE POLICY "Users can view public and mixed channels"
ON public.channels
FOR SELECT
TO public
USING (
  visibility = ANY (ARRAY['public'::text, 'both'::text, 'user_specific_public'::text, 'user_specific_both'::text])
  OR EXISTS (
    SELECT 1
    FROM public.user_channels uc
    WHERE uc.channel_id = channels.id
      AND uc.user_id = auth.uid()
  )
  OR (
    client_id IS NOT NULL
    AND client_id IN (
      SELECT c.id
      FROM public.clients c
      WHERE c.user_id = auth.uid()
    )
  )
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Users with private access can view private channels"
ON public.channels
FOR SELECT
TO authenticated
USING (
  (
    visibility = ANY (ARRAY['private'::text, 'both'::text, 'user_specific_private'::text, 'user_specific_both'::text, 'user_specific'::text])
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
      OR EXISTS (
        SELECT 1
        FROM public.user_channels uc
        WHERE uc.channel_id = channels.id
          AND uc.user_id = auth.uid()
      )
      OR (
        client_id IS NOT NULL
        AND client_id IN (
          SELECT c.id
          FROM public.clients c
          WHERE c.user_id = auth.uid()
        )
      )
      OR public.has_role(auth.uid(), 'admin'::app_role)
    )
  )
);