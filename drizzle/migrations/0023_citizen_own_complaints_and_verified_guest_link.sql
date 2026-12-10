CREATE POLICY "citizens read own complaints" ON public.complaints FOR SELECT TO authenticated USING (citizen_id = auth.uid());
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF TG_OP = 'INSERT' THEN
  INSERT INTO public.profiles(id,email) VALUES (NEW.id,NEW.email) ON CONFLICT(id) DO NOTHING;
  INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'resident') ON CONFLICT DO NOTHING;
 END IF;
 IF NEW.email_confirmed_at IS NOT NULL AND nullif(trim(NEW.email),'') IS NOT NULL THEN
  IF TG_OP = 'INSERT' OR OLD.email_confirmed_at IS DISTINCT FROM NEW.email_confirmed_at OR OLD.email IS DISTINCT FROM NEW.email THEN
   UPDATE public.complaints c SET citizen_id=NEW.id
   FROM public.complaint_private p
   WHERE p.complaint_id=c.id AND c.citizen_id IS NULL AND c.deleted_at IS NULL
     AND lower(trim(p.email))=lower(trim(NEW.email));
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER on_auth_email_verified_link_complaints AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();