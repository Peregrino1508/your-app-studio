DROP POLICY IF EXISTS "Clients view channels via client_channels" ON public.channels;
DROP POLICY IF EXISTS "Clients can view their assigned channels" ON public.channels;
DROP POLICY IF EXISTS "Users view individually assigned channels" ON public.channels;
DROP POLICY IF EXISTS "Clients view videos via client_channels" ON public.videos;
DROP POLICY IF EXISTS "Clients can view their own videos" ON public.videos;
DROP POLICY IF EXISTS "Users view videos from individually assigned channels" ON public.videos;

CREATE POLICY "Specific-area clients view assigned channels"
ON public.channels
FOR SELECT
TO public
USING (
  visibility LIKE 'user_specific%'
  AND EXISTS (
    SELECT 1
    FROM public.client_channels cc
    JOIN public.clients c ON c.id = cc.client_id
    WHERE cc.channel_id = channels.id
      AND c.user_id = auth.uid()
      AND c.access_mode = 'specific_only'
  )
);

CREATE POLICY "Specific-area clients view own channels"
ON public.channels
FOR SELECT
TO public
USING (
  client_id IS NOT NULL
  AND visibility LIKE 'user_specific%'
  AND EXISTS (
    SELECT 1
    FROM public.clients c
    WHERE c.id = channels.client_id
      AND c.user_id = auth.uid()
      AND c.access_mode = 'specific_only'
  )
);

CREATE POLICY "Specific-area users view assigned channels"
ON public.channels
FOR SELECT
TO public
USING (
  visibility LIKE 'user_specific%'
  AND EXISTS (
    SELECT 1
    FROM public.user_channels uc
    JOIN public.user_access_settings uas ON uas.user_id = uc.user_id
    WHERE uc.channel_id = channels.id
      AND uc.user_id = auth.uid()
      AND uas.access_mode = 'specific_only'
  )
);

CREATE POLICY "Specific-area clients view assigned channel videos"
ON public.videos
FOR SELECT
TO public
USING (
  channel_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.client_channels cc
    JOIN public.clients c ON c.id = cc.client_id
    JOIN public.channels ch ON ch.id = cc.channel_id
    WHERE cc.channel_id = videos.channel_id
      AND c.user_id = auth.uid()
      AND c.access_mode = 'specific_only'
      AND COALESCE(NULLIF(videos.visibility, 'channel'), ch.visibility, 'public') LIKE 'user_specific%'
  )
);

CREATE POLICY "Specific-area clients view own videos"
ON public.videos
FOR SELECT
TO public
USING (
  client_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.clients c
    LEFT JOIN public.channels ch ON ch.id = videos.channel_id
    WHERE c.id = videos.client_id
      AND c.user_id = auth.uid()
      AND c.access_mode = 'specific_only'
      AND COALESCE(NULLIF(videos.visibility, 'channel'), ch.visibility, 'public') LIKE 'user_specific%'
  )
);

CREATE POLICY "Specific-area users view assigned channel videos"
ON public.videos
FOR SELECT
TO public
USING (
  channel_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.user_channels uc
    JOIN public.user_access_settings uas ON uas.user_id = uc.user_id
    JOIN public.channels ch ON ch.id = uc.channel_id
    WHERE uc.channel_id = videos.channel_id
      AND uc.user_id = auth.uid()
      AND uas.access_mode = 'specific_only'
      AND COALESCE(NULLIF(videos.visibility, 'channel'), ch.visibility, 'public') LIKE 'user_specific%'
  )
);