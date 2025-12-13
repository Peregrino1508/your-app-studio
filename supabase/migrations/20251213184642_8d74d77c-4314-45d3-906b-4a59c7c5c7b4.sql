-- Create storage bucket for channel avatars
INSERT INTO storage.buckets (id, name, public) VALUES ('channel-avatars', 'channel-avatars', true);

-- Allow anyone to view channel avatars
CREATE POLICY "Anyone can view channel avatars"
ON storage.objects FOR SELECT
USING (bucket_id = 'channel-avatars');

-- Allow admins to upload channel avatars
CREATE POLICY "Admins can upload channel avatars"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'channel-avatars' AND public.has_role(auth.uid(), 'admin'));

-- Allow admins to update channel avatars
CREATE POLICY "Admins can update channel avatars"
ON storage.objects FOR UPDATE
USING (bucket_id = 'channel-avatars' AND public.has_role(auth.uid(), 'admin'));

-- Allow admins to delete channel avatars
CREATE POLICY "Admins can delete channel avatars"
ON storage.objects FOR DELETE
USING (bucket_id = 'channel-avatars' AND public.has_role(auth.uid(), 'admin'));