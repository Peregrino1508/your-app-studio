DROP POLICY IF EXISTS "Authenticated users can view reactions" ON public.video_reactions;
CREATE POLICY "Users view own reactions" ON public.video_reactions FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Comments viewable by authenticated users" ON public.video_comments;
CREATE POLICY "Users view own comments" ON public.video_comments FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')) OR (select public.is_subadmin((select auth.uid()))));