-- Create a function to get user email for admins
CREATE OR REPLACE FUNCTION public.get_user_email_for_admin(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    CASE 
      WHEN has_role(auth.uid(), 'admin'::app_role) THEN 
        (SELECT email FROM auth.users WHERE id = p_user_id)
      ELSE NULL
    END;
$$;