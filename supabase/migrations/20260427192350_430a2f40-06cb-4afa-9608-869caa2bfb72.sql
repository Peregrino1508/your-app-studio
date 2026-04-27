
-- Update handle_new_user to also create the profile from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  -- Create profile from signup metadata if provided
  IF NEW.raw_user_meta_data ? 'first_name' OR NEW.raw_user_meta_data ? 'last_name' THEN
    INSERT INTO public.profiles (
      user_id,
      first_name,
      last_name,
      phone,
      address,
      cep,
      neighborhood,
      state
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
$function$;

-- Ensure profiles.user_id is unique so ON CONFLICT works
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_user_id_unique'
  ) THEN
    -- Only add the constraint if there are no duplicate user_ids
    IF NOT EXISTS (
      SELECT user_id FROM public.profiles GROUP BY user_id HAVING COUNT(*) > 1
    ) THEN
      ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_unique UNIQUE (user_id);
    END IF;
  END IF;
END $$;

-- Make sure the trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
