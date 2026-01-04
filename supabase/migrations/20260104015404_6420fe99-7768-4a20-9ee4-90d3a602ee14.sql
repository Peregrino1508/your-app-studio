-- Create table to track MFA enrollment status
CREATE TABLE public.mfa_settings (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE,
    is_enrolled BOOLEAN NOT NULL DEFAULT false,
    enrolled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.mfa_settings ENABLE ROW LEVEL SECURITY;

-- Users can view their own MFA settings
CREATE POLICY "Users can view own MFA settings"
ON public.mfa_settings
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Users can update their own MFA settings
CREATE POLICY "Users can update own MFA settings"
ON public.mfa_settings
FOR UPDATE
TO authenticated
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id)
WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Users can insert their own MFA settings
CREATE POLICY "Users can insert own MFA settings"
ON public.mfa_settings
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Admins can view all MFA settings
CREATE POLICY "Admins can view all MFA settings"
ON public.mfa_settings
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create trigger for updated_at
CREATE TRIGGER update_mfa_settings_updated_at
BEFORE UPDATE ON public.mfa_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to check if admin has MFA enrolled
CREATE OR REPLACE FUNCTION public.admin_has_mfa(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(
        (SELECT is_enrolled FROM public.mfa_settings WHERE user_id = p_user_id),
        false
    );
$$;