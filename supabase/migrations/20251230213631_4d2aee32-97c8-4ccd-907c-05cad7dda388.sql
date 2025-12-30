-- Create a trigger function to automatically create user_status when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user_status()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.user_status (user_id, status)
  VALUES (NEW.id, 'pending')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Create a unique constraint on user_id to prevent duplicates
ALTER TABLE public.user_status ADD CONSTRAINT user_status_user_id_unique UNIQUE (user_id);

-- Create trigger on auth.users to automatically create user_status
CREATE TRIGGER on_auth_user_created_status
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_status();