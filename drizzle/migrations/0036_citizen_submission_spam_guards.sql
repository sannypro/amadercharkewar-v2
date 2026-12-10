CREATE TABLE public.citizen_submission_limits (
 client_key text NOT NULL,
 form text NOT NULL,
 stamps timestamptz[] NOT NULL DEFAULT '{}',
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(client_key, form)
);
GRANT ALL ON public.citizen_submission_limits TO service_role;
ALTER TABLE public.citizen_submission_limits ENABLE ROW LEVEL SECURITY;
CREATE INDEX citizen_submission_limits_updated_idx ON public.citizen_submission_limits(updated_at);
CREATE OR REPLACE FUNCTION public.submit_guarded_citizen_form(_form text, _payload jsonb, _client_key text, _user_id uuid, _honeypot text, _elapsed_ms integer)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _now timestamptz := clock_timestamp(); _stamps timestamptz[]; _limit integer; _result text;
BEGIN
 IF _form NOT IN ('complaint','question') OR _form IS NULL THEN RAISE EXCEPTION 'invalid form'; END IF;
 IF _client_key IS NULL OR _client_key !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid client'; END IF;
 IF coalesce(_honeypot,'') <> '' THEN RAISE EXCEPTION 'spam rejected'; END IF;
 IF _elapsed_ms IS NULL OR _elapsed_ms < 2000 OR _elapsed_ms > 86400000 THEN RAISE EXCEPTION 'form timing rejected'; END IF;
 IF _payload IS NULL OR jsonb_typeof(_payload) <> 'object' THEN RAISE EXCEPTION 'invalid payload'; END IF;
 _limit := CASE WHEN _form = 'complaint' THEN 5 ELSE 10 END;
 INSERT INTO public.citizen_submission_limits(client_key,form) VALUES (_client_key,_form) ON CONFLICT DO NOTHING;
 SELECT stamps INTO _stamps FROM public.citizen_submission_limits WHERE client_key=_client_key AND form=_form FOR UPDATE;
 SELECT coalesce(array_agg(s), '{}') INTO _stamps FROM unnest(_stamps) s WHERE s > _now - interval '1 hour';
 IF cardinality(_stamps) >= _limit THEN RAISE EXCEPTION 'hourly rate limited'; END IF;
 -- Identity comes only from the trusted server after verifying the optional Auth bearer.
 PERFORM set_config('request.jwt.claims', jsonb_build_object('sub',_user_id,'role','authenticated')::text, true);
 PERFORM set_config('request.jwt.claim.sub', coalesce(_user_id::text,''), true);
 IF _form = 'complaint' THEN
   _result := public.submit_complaint(_payload->>'title',_payload->>'description',_payload->>'category',(_payload->>'village')::uuid,_payload->>'location',(_payload->>'wantsPublic')::boolean,(_payload->>'anonymous')::boolean,_payload->>'name',_payload->>'phone',_payload->>'pin',_payload->>'email');
 ELSE
   PERFORM public.submit_question(_payload->>'question',_payload->>'name');
   _result := 'submitted';
 END IF;
 UPDATE public.citizen_submission_limits SET stamps=array_append(_stamps,_now),updated_at=_now WHERE client_key=_client_key AND form=_form;
 -- Bounded cleanup; no periodic background jobs or citizen payload storage.
 DELETE FROM public.citizen_submission_limits WHERE (client_key,form) IN (SELECT client_key,form FROM public.citizen_submission_limits WHERE updated_at < _now - interval '2 days' ORDER BY updated_at LIMIT 100);
 RETURN _result;
END $$;
REVOKE ALL ON FUNCTION public.submit_guarded_citizen_form(text,jsonb,text,uuid,text,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_guarded_citizen_form(text,jsonb,text,uuid,text,integer) TO service_role;
COMMENT ON FUNCTION public.submit_guarded_citizen_form(text,jsonb,text,uuid,text,integer) IS 'Service-only validated citizen submissions. Legacy public submit_complaint/submit_question access must be retired after updated forms are published.';