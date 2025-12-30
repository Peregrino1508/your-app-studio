-- Add new columns to profiles table
ALTER TABLE public.profiles
ADD COLUMN cep text,
ADD COLUMN neighborhood text,
ADD COLUMN state text;