DO $$ DECLARE r record; BEGIN
FOR r IN SELECT conname FROM pg_constraint WHERE conrelid='public.complaint_read_receipts'::regclass AND contype='f' AND confrelid='public.complaints'::regclass LOOP
  EXECUTE format('ALTER TABLE public.complaint_read_receipts DROP CONSTRAINT %I', r.conname);
END LOOP; END $$;
ALTER TABLE public.complaint_read_receipts ADD CONSTRAINT complaint_read_receipts_complaint_id_fkey FOREIGN KEY (complaint_id) REFERENCES public.complaints(id) ON DELETE CASCADE;