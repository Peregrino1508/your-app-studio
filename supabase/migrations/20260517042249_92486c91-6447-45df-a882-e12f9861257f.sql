CREATE POLICY "Admins and subadmins can delete any comment"
ON public.video_comments
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'subadmin'));