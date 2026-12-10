
-- Treat an empty email string as NULL so the app can always pass a string
CREATE OR REPLACE FUNCTION public.submit_complaint(_title text, _description text, _category text, _village_id uuid, _location text, _wants_public boolean, _is_anonymous boolean, _name text, _phone text, _pin text, _email text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _tn text; _id uuid; _ward uuid;
BEGIN
  IF length(coalesce(_title,'')) < 5 OR length(_title) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  IF length(coalesce(_description,'')) < 20 OR length(_description) > 5000 THEN RAISE EXCEPTION 'invalid description'; END IF;
  IF _pin !~ '^[0-9]{4,8}$' THEN RAISE EXCEPTION 'invalid pin'; END IF;
  IF _email IS NOT NULL AND _email <> '' AND _email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'invalid email'; END IF;
  IF (SELECT count(*) FROM public.complaints WHERE created_at > now() - interval '1 minute') > 20 THEN RAISE EXCEPTION 'rate limited'; END IF;
  SELECT ward_id INTO _ward FROM public.villages WHERE id = _village_id;
  IF _ward IS NULL THEN RAISE EXCEPTION 'invalid village'; END IF;
  _tn := 'CK-' || to_char(now(),'YYMMDD') || '-' || upper(substr(encode(gen_random_bytes(4),'hex'),1,6));
  INSERT INTO public.complaints(tracking_no,title,description,category,village_id,ward_id,location,wants_public,citizen_id)
    VALUES (_tn, _title, _description, left(_category,60), _village_id, _ward, left(_location,300), _wants_public, auth.uid())
    RETURNING id INTO _id;
  INSERT INTO public.complaint_private(complaint_id,is_anonymous,name,phone,email,pin_hash)
    VALUES (_id, _is_anonymous,
      CASE WHEN _is_anonymous THEN NULL ELSE left(_name,100) END,
      CASE WHEN _is_anonymous THEN NULL ELSE left(_phone,20) END,
      nullif(left(_email,200),''), crypt(_pin, gen_salt('bf')));
  RETURN _tn;
END $$;
