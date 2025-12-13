-- Create series table (novelas)
CREATE TABLE public.series (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    thumbnail_url TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;

-- Policies for series
CREATE POLICY "Anyone can view series"
ON public.series FOR SELECT
USING (true);

CREATE POLICY "Admins can insert series"
ON public.series FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update series"
ON public.series FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete series"
ON public.series FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create seasons table
CREATE TABLE public.seasons (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    series_id UUID NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
    season_number INTEGER NOT NULL DEFAULT 1,
    name TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (series_id, season_number)
);

-- Enable RLS
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;

-- Policies for seasons
CREATE POLICY "Anyone can view seasons"
ON public.seasons FOR SELECT
USING (true);

CREATE POLICY "Admins can insert seasons"
ON public.seasons FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update seasons"
ON public.seasons FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete seasons"
ON public.seasons FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add series_id and season_id to videos table
ALTER TABLE public.videos ADD COLUMN series_id UUID REFERENCES public.series(id) ON DELETE SET NULL;
ALTER TABLE public.videos ADD COLUMN season_id UUID REFERENCES public.seasons(id) ON DELETE SET NULL;
ALTER TABLE public.videos ADD COLUMN episode_number INTEGER;