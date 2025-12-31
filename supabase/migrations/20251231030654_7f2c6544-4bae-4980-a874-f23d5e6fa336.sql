-- Create user access settings table
CREATE TABLE public.user_access_settings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL UNIQUE,
    access_mode text NOT NULL DEFAULT 'public_only',
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT valid_access_mode CHECK (access_mode IN ('both', 'private_only', 'public_only'))
);

-- Enable RLS
ALTER TABLE public.user_access_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can view all user access settings"
ON public.user_access_settings FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert user access settings"
ON public.user_access_settings FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update user access settings"
ON public.user_access_settings FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete user access settings"
ON public.user_access_settings FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their own access settings"
ON public.user_access_settings FOR SELECT
USING (auth.uid() = user_id);

-- Create user channels table (for channel assignments to regular users)
CREATE TABLE public.user_channels (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    channel_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE(user_id, channel_id)
);

-- Enable RLS
ALTER TABLE public.user_channels ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can view all user channels"
ON public.user_channels FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert user channels"
ON public.user_channels FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete user channels"
ON public.user_channels FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their own channel assignments"
ON public.user_channels FOR SELECT
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_user_access_settings_updated_at
BEFORE UPDATE ON public.user_access_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();