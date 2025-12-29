-- Create junction table for client-channel relationships
CREATE TABLE public.client_channels (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE(client_id, channel_id)
);

-- Enable RLS
ALTER TABLE public.client_channels ENABLE ROW LEVEL SECURITY;

-- Admins can manage client-channel relationships
CREATE POLICY "Admins can view client channels"
ON public.client_channels
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert client channels"
ON public.client_channels
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete client channels"
ON public.client_channels
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Clients can view their own channel assignments
CREATE POLICY "Clients can view their own channel assignments"
ON public.client_channels
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.clients
        WHERE clients.id = client_channels.client_id
        AND clients.user_id = auth.uid()
    )
);