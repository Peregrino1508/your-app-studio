-- Create a user_status table to track approval status
CREATE TABLE public.user_status (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL UNIQUE,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    approved_by uuid,
    approved_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_status ENABLE ROW LEVEL SECURITY;

-- Policies
-- Users can view their own status
CREATE POLICY "Users can view their own status"
ON public.user_status
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can view all statuses
CREATE POLICY "Admins can view all statuses"
ON public.user_status
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Admins can update statuses (approve/reject)
CREATE POLICY "Admins can update statuses"
ON public.user_status
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- Anyone authenticated can insert their own status (for self-registration)
CREATE POLICY "Users can insert their own status"
ON public.user_status
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Admins can insert status for any user (for admin registration)
CREATE POLICY "Admins can insert any status"
ON public.user_status
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Trigger to update updated_at
CREATE TRIGGER update_user_status_updated_at
BEFORE UPDATE ON public.user_status
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to check if user is approved
CREATE OR REPLACE FUNCTION public.is_user_approved(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_status
        WHERE user_id = p_user_id AND status = 'approved'
    );
$$;