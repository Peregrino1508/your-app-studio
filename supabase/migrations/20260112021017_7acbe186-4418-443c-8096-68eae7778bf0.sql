-- Add file_size column to videos table (in bytes)
ALTER TABLE public.videos 
ADD COLUMN file_size bigint DEFAULT 0;

-- Create table to track data transfers
CREATE TABLE public.data_transfers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE,
  user_id uuid,
  bytes_transferred bigint NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.data_transfers ENABLE ROW LEVEL SECURITY;

-- Admin can view all data transfers
CREATE POLICY "Admins can view all data transfers"
ON public.data_transfers
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admin can insert data transfers
CREATE POLICY "Admins can insert data transfers"
ON public.data_transfers
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Users can insert their own data transfers
CREATE POLICY "Users can insert own data transfers"
ON public.data_transfers
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create function to get total data transferred
CREATE OR REPLACE FUNCTION public.get_total_data_transferred()
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(bytes_transferred), 0)::bigint
  FROM data_transfers;
$$;

-- Create function to get total estimated data (sum of all video file sizes * view_count)
CREATE OR REPLACE FUNCTION public.get_estimated_total_transfer()
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(COALESCE(file_size, 0) * COALESCE(view_count, 0)), 0)::bigint
  FROM videos;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_total_data_transferred() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_estimated_total_transfer() TO authenticated;