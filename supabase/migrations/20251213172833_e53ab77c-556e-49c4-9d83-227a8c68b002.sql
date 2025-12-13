-- Create channels table
CREATE TABLE public.channels (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    avatar_url TEXT,
    subscriber_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;

-- Policies for channels
CREATE POLICY "Anyone can view channels"
ON public.channels FOR SELECT
USING (true);

CREATE POLICY "Admins can insert channels"
ON public.channels FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update channels"
ON public.channels FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete channels"
ON public.channels FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create channel subscriptions table
CREATE TABLE public.channel_subscriptions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, channel_id)
);

-- Enable RLS
ALTER TABLE public.channel_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies for subscriptions
CREATE POLICY "Anyone can view subscriptions"
ON public.channel_subscriptions FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can subscribe"
ON public.channel_subscriptions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unsubscribe"
ON public.channel_subscriptions FOR DELETE
USING (auth.uid() = user_id);

-- Add channel_id to videos table
ALTER TABLE public.videos ADD COLUMN channel_id UUID REFERENCES public.channels(id) ON DELETE SET NULL;

-- Function to update subscriber count
CREATE OR REPLACE FUNCTION public.update_subscriber_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.channels SET subscriber_count = subscriber_count + 1 WHERE id = NEW.channel_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.channels SET subscriber_count = subscriber_count - 1 WHERE id = OLD.channel_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

-- Trigger for subscriber count
CREATE TRIGGER update_channel_subscribers
AFTER INSERT OR DELETE ON public.channel_subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.update_subscriber_count();