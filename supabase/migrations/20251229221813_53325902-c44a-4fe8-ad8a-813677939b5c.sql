-- Add visibility mode to channels
ALTER TABLE public.channels 
ADD COLUMN visibility text NOT NULL DEFAULT 'public' 
CHECK (visibility IN ('public', 'private', 'both'));

-- Add optional client_id for channels that are exclusively for a client
ALTER TABLE public.channels 
ADD COLUMN client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL;

-- Update RLS policy to allow clients to see their assigned channels
CREATE POLICY "Clients can view their assigned channels"
ON public.channels
FOR SELECT
USING (
    client_id IS NOT NULL AND
    EXISTS (
        SELECT 1 FROM public.clients
        WHERE clients.id = channels.client_id
        AND clients.user_id = auth.uid()
    )
);