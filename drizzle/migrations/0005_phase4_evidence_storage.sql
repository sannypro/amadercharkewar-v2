
-- complaint-evidence bucket policies: staff read/manage all; signed-in users upload only into their own folder (guest uploads go through a PIN-verified server function)
CREATE POLICY "evidence staff read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'complaint-evidence' AND is_staff(auth.uid()));
CREATE POLICY "evidence own upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'complaint-evidence' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "evidence own read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'complaint-evidence' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "evidence staff delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'complaint-evidence' AND has_role(auth.uid(), 'super_admin'));
