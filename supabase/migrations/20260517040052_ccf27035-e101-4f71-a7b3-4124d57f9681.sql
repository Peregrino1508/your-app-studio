
-- Allow subadmins to manage their OWN access settings
CREATE POLICY "Subadmins manage own access settings select"
ON public.user_access_settings FOR SELECT
USING (is_subadmin(auth.uid()) AND auth.uid() = user_id);

CREATE POLICY "Subadmins manage own access settings insert"
ON public.user_access_settings FOR INSERT
WITH CHECK (is_subadmin(auth.uid()) AND auth.uid() = user_id);

CREATE POLICY "Subadmins manage own access settings update"
ON public.user_access_settings FOR UPDATE
USING (is_subadmin(auth.uid()) AND auth.uid() = user_id)
WITH CHECK (is_subadmin(auth.uid()) AND auth.uid() = user_id);
