-- Update is_user_approved function to also check if user is admin (admins are always approved)
CREATE OR REPLACE FUNCTION public.is_user_approved(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT 
        -- Admins are always approved
        CASE WHEN EXISTS (
            SELECT 1 FROM public.user_roles
            WHERE user_id = p_user_id AND role = 'admin'
        ) THEN true
        -- Otherwise check user_status
        ELSE EXISTS (
            SELECT 1 FROM public.user_status
            WHERE user_id = p_user_id AND status = 'approved'
        )
        END;
$$;