-- ============================================================
-- Helper functions
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_subadmin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = 'subadmin'::app_role
  );
$$;

CREATE OR REPLACE FUNCTION public.subadmin_owns_user(_target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_status
    WHERE user_id = _target_user_id
      AND created_by_admin = auth.uid()
  );
$$;

-- Update get_user_email_for_admin: allow admins (any user) and subadmins (their users)
CREATE OR REPLACE FUNCTION public.get_user_email_for_admin(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    CASE 
      WHEN public.has_role(auth.uid(), 'admin'::app_role) THEN 
        (SELECT email FROM auth.users WHERE id = p_user_id)
      WHEN public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(p_user_id) THEN
        (SELECT email FROM auth.users WHERE id = p_user_id)
      ELSE NULL
    END;
$$;

-- Update handle_new_user to capture created_by_admin from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_created_by uuid;
BEGIN
  v_created_by := NULLIF(NEW.raw_user_meta_data->>'created_by_admin', '')::uuid;

  INSERT INTO public.user_status (user_id, status, created_by_admin)
  VALUES (NEW.id, 'pending', v_created_by)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_access_settings (user_id, access_mode)
  VALUES (NEW.id, 'public_only')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.notification_settings (user_id, new_video_notifications)
  VALUES (NEW.id, true)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  IF NEW.raw_user_meta_data ? 'first_name' OR NEW.raw_user_meta_data ? 'last_name' THEN
    INSERT INTO public.profiles (
      user_id, first_name, last_name, phone, address, cep, neighborhood, state
    )
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
      COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'phone', ''),
      NULLIF(NEW.raw_user_meta_data->>'address', ''),
      NULLIF(NEW.raw_user_meta_data->>'cep', ''),
      NULLIF(NEW.raw_user_meta_data->>'neighborhood', ''),
      NULLIF(NEW.raw_user_meta_data->>'state', '')
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- ============================================================
-- RLS Policies for subadmin (parallel to existing admin policies)
-- ============================================================

-- channels: subadmin scoped by created_by
CREATE POLICY "Subadmins manage own channels"
ON public.channels FOR ALL TO authenticated
USING (public.is_subadmin(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_subadmin(auth.uid()) AND created_by = auth.uid());

-- series
CREATE POLICY "Subadmins manage own series"
ON public.series FOR ALL TO authenticated
USING (public.is_subadmin(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_subadmin(auth.uid()) AND created_by = auth.uid());

-- seasons: tied to series ownership
CREATE POLICY "Subadmins manage seasons of own series"
ON public.seasons FOR ALL TO authenticated
USING (
  public.is_subadmin(auth.uid())
  AND EXISTS (SELECT 1 FROM public.series s WHERE s.id = seasons.series_id AND s.created_by = auth.uid())
)
WITH CHECK (
  public.is_subadmin(auth.uid())
  AND EXISTS (SELECT 1 FROM public.series s WHERE s.id = seasons.series_id AND s.created_by = auth.uid())
);

-- videos
CREATE POLICY "Subadmins manage own videos"
ON public.videos FOR ALL TO authenticated
USING (public.is_subadmin(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_subadmin(auth.uid()) AND created_by = auth.uid());

-- live_streams
CREATE POLICY "Subadmins manage own live streams"
ON public.live_streams FOR ALL TO authenticated
USING (public.is_subadmin(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_subadmin(auth.uid()) AND created_by = auth.uid());

-- clients (records created by this subadmin)
CREATE POLICY "Subadmins manage own clients"
ON public.clients FOR ALL TO authenticated
USING (public.is_subadmin(auth.uid()) AND created_by = auth.uid())
WITH CHECK (public.is_subadmin(auth.uid()) AND created_by = auth.uid());

-- user_status: subadmin manages their users
CREATE POLICY "Subadmins view own users status"
ON public.user_status FOR SELECT TO authenticated
USING (public.is_subadmin(auth.uid()) AND created_by_admin = auth.uid());

CREATE POLICY "Subadmins update own users status"
ON public.user_status FOR UPDATE TO authenticated
USING (public.is_subadmin(auth.uid()) AND created_by_admin = auth.uid())
WITH CHECK (public.is_subadmin(auth.uid()) AND created_by_admin = auth.uid());

CREATE POLICY "Subadmins insert users status"
ON public.user_status FOR INSERT TO authenticated
WITH CHECK (public.is_subadmin(auth.uid()) AND created_by_admin = auth.uid());

-- user_roles: subadmin only sees + manages 'user' role on their users
CREATE POLICY "Subadmins view own users roles"
ON public.user_roles FOR SELECT TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins insert user role for own users"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (
  public.is_subadmin(auth.uid())
  AND role = 'user'::app_role
  AND public.subadmin_owns_user(user_id)
);

CREATE POLICY "Subadmins delete user role for own users"
ON public.user_roles FOR DELETE TO authenticated
USING (
  public.is_subadmin(auth.uid())
  AND role = 'user'::app_role
  AND public.subadmin_owns_user(user_id)
);

-- profiles
CREATE POLICY "Subadmins view own users profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins update own users profiles"
ON public.profiles FOR UPDATE TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id))
WITH CHECK (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins insert own users profiles"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

-- user_access_settings
CREATE POLICY "Subadmins view own users access settings"
ON public.user_access_settings FOR SELECT TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins insert own users access settings"
ON public.user_access_settings FOR INSERT TO authenticated
WITH CHECK (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins update own users access settings"
ON public.user_access_settings FOR UPDATE TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id))
WITH CHECK (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins delete own users access settings"
ON public.user_access_settings FOR DELETE TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

-- user_channels: subadmin can assign only their own channels to their own users
CREATE POLICY "Subadmins view own users channel assignments"
ON public.user_channels FOR SELECT TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins insert own users channel assignments"
ON public.user_channels FOR INSERT TO authenticated
WITH CHECK (
  public.is_subadmin(auth.uid())
  AND public.subadmin_owns_user(user_id)
  AND EXISTS (SELECT 1 FROM public.channels c WHERE c.id = channel_id AND c.created_by = auth.uid())
);

CREATE POLICY "Subadmins delete own users channel assignments"
ON public.user_channels FOR DELETE TO authenticated
USING (public.is_subadmin(auth.uid()) AND public.subadmin_owns_user(user_id));

-- mp_payments: subadmin can view payments of their users (for renewals/expiry display)
CREATE POLICY "Subadmins view own users payments"
ON public.mp_payments FOR SELECT TO authenticated
USING (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins insert payments for own users"
ON public.mp_payments FOR INSERT TO authenticated
WITH CHECK (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins update payments for own users"
ON public.mp_payments FOR UPDATE TO authenticated
USING (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id))
WITH CHECK (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id));

-- admin_notifications: subadmin sees only notifications about their own users
CREATE POLICY "Subadmins view own users notifications"
ON public.admin_notifications FOR SELECT TO authenticated
USING (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins update own users notifications"
ON public.admin_notifications FOR UPDATE TO authenticated
USING (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id))
WITH CHECK (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id));

CREATE POLICY "Subadmins insert notifications about own users"
ON public.admin_notifications FOR INSERT TO authenticated
WITH CHECK (public.is_subadmin(auth.uid()) AND user_id IS NOT NULL AND public.subadmin_owns_user(user_id));
