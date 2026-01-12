-- Criar tabela para rastrear tempo de visualização
CREATE TABLE public.video_watch_time (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE,
  user_id uuid,
  session_id text,
  watch_seconds integer NOT NULL DEFAULT 0,
  bytes_transferred bigint NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.video_watch_time ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can insert watch time"
ON public.video_watch_time
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anyone can update their own watch time"
ON public.video_watch_time
FOR UPDATE
USING (true);

CREATE POLICY "Admins can view all watch time"
ON public.video_watch_time
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their own watch time"
ON public.video_watch_time
FOR SELECT
USING (user_id = auth.uid() OR session_id IS NOT NULL);

-- Admins can delete
CREATE POLICY "Admins can delete watch time"
ON public.video_watch_time
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Função para calcular total de bytes transferidos baseado em tempo de visualização
CREATE OR REPLACE FUNCTION public.get_total_bytes_by_watch_time()
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(bytes_transferred), 0)::bigint
  FROM video_watch_time;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_total_bytes_by_watch_time() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_total_bytes_by_watch_time() TO anon;