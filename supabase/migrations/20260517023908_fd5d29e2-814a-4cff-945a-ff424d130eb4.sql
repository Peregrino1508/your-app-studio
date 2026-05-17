
-- Owner resolver
CREATE OR REPLACE FUNCTION public.get_user_owner(_user_id uuid)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN NULL
    WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin'::app_role) THEN _user_id
    WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'subadmin'::app_role) THEN _user_id
    ELSE COALESCE(
      (SELECT created_by_admin FROM public.user_status WHERE user_id = _user_id AND created_by_admin IS NOT NULL LIMIT 1),
      (SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role ORDER BY user_id LIMIT 1)
    )
  END;
$$;

-- Backfill ownership of legacy content to the admin
UPDATE public.channels
SET created_by = (SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role ORDER BY user_id LIMIT 1)
WHERE created_by IS NULL;

UPDATE public.videos
SET created_by = (SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role ORDER BY user_id LIMIT 1)
WHERE created_by IS NULL;

UPDATE public.series
SET created_by = (SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role ORDER BY user_id LIMIT 1)
WHERE created_by IS NULL;

-- === CHANNELS: replace broad SELECT policies with owner-scoped versions ===
DROP POLICY IF EXISTS "Users can view public and mixed channels" ON public.channels;
DROP POLICY IF EXISTS "Users with private access can view private channels" ON public.channels;
DROP POLICY IF EXISTS "Users can view their assigned channels" ON public.channels;

CREATE POLICY "Users view public channels of their owner"
ON public.channels FOR SELECT
USING (
  (visibility = ANY (ARRAY['public','both','user_specific_public','user_specific_both']))
  AND created_by = public.get_user_owner(auth.uid())
);

CREATE POLICY "Users view private channels of their owner"
ON public.channels FOR SELECT
USING (
  (visibility = ANY (ARRAY['private','both','user_specific_private','user_specific_both']))
  AND created_by = public.get_user_owner(auth.uid())
  AND (
    EXISTS (SELECT 1 FROM public.user_access_settings uas
            WHERE uas.user_id = auth.uid()
              AND uas.access_mode = ANY (ARRAY['private_only','both']))
    OR EXISTS (SELECT 1 FROM public.clients c
               WHERE c.user_id = auth.uid()
                 AND c.access_mode = ANY (ARRAY['private_only','both']))
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
);

CREATE POLICY "Users view individually assigned channels"
ON public.channels FOR SELECT
USING (
  EXISTS (SELECT 1 FROM public.user_channels uc
          WHERE uc.channel_id = channels.id AND uc.user_id = auth.uid())
);

-- === VIDEOS: replace broad SELECT policies with owner-scoped versions ===
DROP POLICY IF EXISTS "Users can view public and mixed videos" ON public.videos;
DROP POLICY IF EXISTS "Users with private access can view private videos" ON public.videos;
DROP POLICY IF EXISTS "Users can view videos from their assigned channels" ON public.videos;

CREATE POLICY "Users view videos from owner channels"
ON public.videos FOR SELECT
USING (
  (
    channel_id IS NULL AND created_by = public.get_user_owner(auth.uid())
  )
  OR EXISTS (
    SELECT 1 FROM public.channels c
    WHERE c.id = videos.channel_id
      AND c.created_by = public.get_user_owner(auth.uid())
  )
);

CREATE POLICY "Users view videos from individually assigned channels"
ON public.videos FOR SELECT
USING (
  channel_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_channels uc
    WHERE uc.channel_id = videos.channel_id AND uc.user_id = auth.uid()
  )
);

-- === SERIES: scope by owner ===
DROP POLICY IF EXISTS "Anyone can view series" ON public.series;

CREATE POLICY "Users view series of their owner"
ON public.series FOR SELECT
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR created_by = public.get_user_owner(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.channels c
    WHERE c.id = series.channel_id
      AND c.created_by = public.get_user_owner(auth.uid())
  )
);
