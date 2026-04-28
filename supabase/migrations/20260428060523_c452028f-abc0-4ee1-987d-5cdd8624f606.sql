
-- Function to check if a user has active (non-expired) access
CREATE OR REPLACE FUNCTION public.is_user_active(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    -- Admins always active
    CASE WHEN EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = p_user_id AND role = 'admin'
    ) THEN true
    -- Must be approved
    WHEN NOT EXISTS (
      SELECT 1 FROM public.user_status
      WHERE user_id = p_user_id AND status = 'approved'
    ) THEN false
    -- If approved: check latest payment expiry. No payment row => still active (legacy).
    ELSE COALESCE(
      (
        SELECT (expires_at IS NULL OR expires_at > now())
        FROM public.mp_payments
        WHERE user_id = p_user_id AND status = 'approved'
        ORDER BY created_at DESC
        LIMIT 1
      ),
      true
    )
    END;
$$;

-- Update is_user_approved to also enforce expiration so existing checks block expired users
CREATE OR REPLACE FUNCTION public.is_user_approved(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_user_active(p_user_id);
$$;
