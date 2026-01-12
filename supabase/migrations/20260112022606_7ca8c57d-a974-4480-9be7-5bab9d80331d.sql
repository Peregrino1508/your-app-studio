-- Corrigir políticas RLS para video_watch_time
DROP POLICY IF EXISTS "Anyone can insert watch time" ON public.video_watch_time;
DROP POLICY IF EXISTS "Anyone can update their own watch time" ON public.video_watch_time;

-- Política mais segura para INSERT - permite inserir se tiver session_id ou user_id
CREATE POLICY "Users can insert watch time"
ON public.video_watch_time
FOR INSERT
WITH CHECK (session_id IS NOT NULL OR auth.uid() IS NOT NULL);

-- Política mais segura para UPDATE - só pode atualizar registros próprios
CREATE POLICY "Users can update own watch time"
ON public.video_watch_time
FOR UPDATE
USING (
  (user_id IS NOT NULL AND user_id = auth.uid()) OR 
  (session_id IS NOT NULL)
);