-- Update the trigger function to handle all initial setup for new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Initialize user status
  INSERT INTO public.user_status (user_id, status)
  VALUES (NEW.id, 'pending')
  ON CONFLICT (user_id) DO NOTHING;

  -- Initialize user access settings
  INSERT INTO public.user_access_settings (user_id, access_mode)
  VALUES (NEW.id, 'public_only')
  ON CONFLICT (user_id) DO NOTHING;

  -- Initialize notification settings
  INSERT INTO public.notification_settings (user_id, new_video_notifications)
  VALUES (NEW.id, true)
  ON CONFLICT (user_id) DO NOTHING;

  -- Assign default 'user' role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Update the trigger to use the new function name and ensure it handles all new signups
DROP TRIGGER IF EXISTS on_auth_user_created_status ON auth.users;
CREATE TRIGGER on_auth_user_created_status
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
