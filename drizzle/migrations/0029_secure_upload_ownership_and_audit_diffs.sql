ALTER POLICY "media staff upload" ON storage.objects WITH CHECK (bucket_id = 'media' AND public.is_staff(auth.uid()) AND owner = auth.uid());
ALTER POLICY "media staff update" ON storage.objects WITH CHECK (bucket_id = 'media' AND public.is_staff(auth.uid()) AND owner = auth.uid());
ALTER POLICY "evidence own upload" ON storage.objects WITH CHECK (bucket_id = 'complaint-evidence' AND (storage.foldername(name))[1] = auth.uid()::text AND owner = auth.uid());
ALTER POLICY "perms readable" ON public.role_permissions USING (public.is_staff(auth.uid()));
CREATE OR REPLACE FUNCTION public.audit_trigger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _before jsonb; _after jsonb; _row jsonb; _rid uuid; _diff jsonb;
BEGIN
 _before := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) - ARRAY['pin_hash','client_hash'] END;
 _after := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) - ARRAY['pin_hash','client_hash'] END;
 _row := coalesce(_after,_before);
 BEGIN _rid := (_row->>'id')::uuid; EXCEPTION WHEN OTHERS THEN _rid := NULL; END;
 SELECT coalesce(jsonb_object_agg(k,jsonb_build_object('before',_before->k,'after',_after->k)), '{}'::jsonb) INTO _diff
 FROM (SELECT jsonb_object_keys(coalesce(_before,'{}') || coalesce(_after,'{}')) AS k) keys
 WHERE (_before->k) IS DISTINCT FROM (_after->k) AND k NOT IN ('updated_at','created_at');
 INSERT INTO public.audit_logs(actor_id,action,table_name,record_id,details) VALUES(auth.uid(),TG_OP,TG_TABLE_NAME,_rid,jsonb_build_object('before',_before,'after',_after,'diff',_diff));
 RETURN COALESCE(NEW,OLD);
END $$;
CREATE OR REPLACE FUNCTION public.capture_audit_actor() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _actor jsonb;
BEGIN
 SELECT jsonb_build_object('name',p.display_name,'email',p.email,'roles',coalesce((SELECT jsonb_agg(ur.role) FROM public.user_roles ur WHERE ur.user_id=NEW.actor_id),'[]'::jsonb)) INTO _actor FROM public.profiles p WHERE p.id=NEW.actor_id;
 NEW.details := coalesce(NEW.details,'{}'::jsonb) || jsonb_build_object('actor',coalesce(_actor,jsonb_build_object('name',NULL,'email',NULL,'roles','[]'::jsonb)));
 RETURN NEW;
END $$;
CREATE TRIGGER capture_audit_actor BEFORE INSERT ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.capture_audit_actor();