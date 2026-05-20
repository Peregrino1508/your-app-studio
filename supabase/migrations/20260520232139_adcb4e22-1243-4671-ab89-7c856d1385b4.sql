-- Allow specific-area clients to see channels assigned via client_channels
CREATE POLICY "Clients view channels via client_channels"
ON public.channels
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.client_channels cc
    JOIN public.clients c ON c.id = cc.client_id
    WHERE cc.channel_id = channels.id
      AND c.user_id = auth.uid()
  )
);

-- Allow specific-area clients to see videos belonging to channels assigned to them via client_channels
CREATE POLICY "Clients view videos via client_channels"
ON public.videos
FOR SELECT
TO public
USING (
  channel_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.client_channels cc
    JOIN public.clients c ON c.id = cc.client_id
    WHERE cc.channel_id = videos.channel_id
      AND c.user_id = auth.uid()
  )
);