-- Create clients table for special client accounts
CREATE TABLE public.clients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- Create policies for clients table
CREATE POLICY "Admins can view all clients"
  ON public.clients
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert clients"
  ON public.clients
  FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update clients"
  ON public.clients
  FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete clients"
  ON public.clients
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Users can view their own client record
CREATE POLICY "Users can view their own client record"
  ON public.clients
  FOR SELECT
  USING (auth.uid() = user_id);

-- Add client_id column to videos table
ALTER TABLE public.videos
  ADD COLUMN client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;

-- Create index for faster queries
CREATE INDEX idx_videos_client_id ON public.videos(client_id);

-- Update RLS policy for videos to allow clients to see their videos
CREATE POLICY "Clients can view their own videos"
  ON public.videos
  FOR SELECT
  USING (
    client_id IS NOT NULL 
    AND EXISTS (
      SELECT 1 FROM public.clients 
      WHERE clients.id = videos.client_id 
      AND clients.user_id = auth.uid()
    )
  );