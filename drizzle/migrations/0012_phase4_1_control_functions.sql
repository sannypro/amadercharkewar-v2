CREATE OR REPLACE FUNCTION public.feature_available(_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT coalesce((SELECT state IN ('enabled','hidden') FROM public.feature_flags WHERE key = _key), true)
$$;

CREATE OR REPLACE FUNCTION public.submit_complaint(_title text, _description text, _category text, _village_id uuid, _location text, _wants_public boolean, _is_anonymous boolean, _name text, _phone text, _pin text, _email text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE _tn text; _id uuid; _ward uuid;
BEGIN
  IF NOT public.feature_available('complaint_submission') THEN RAISE EXCEPTION 'feature disabled'; END IF;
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
END $function$;

CREATE OR REPLACE FUNCTION public.submit_question(_question text, _name text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.feature_available('public_qa') then raise exception 'feature disabled'; end if;
  if length(coalesce(_question,'')) < 10 or length(_question) > 1000 then raise exception 'invalid question'; end if;
  if (select count(*) from public.questions where created_at > now() - interval '1 minute') > 20 then raise exception 'rate limited'; end if;
  insert into public.questions(question, asker_name) values (_question, left(nullif(trim(_name),''),80));
end $function$;

CREATE OR REPLACE FUNCTION public.set_feature_flag(_key text, _state text, _maintenance_message text DEFAULT NULL, _unavailable_message text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'super_admin') THEN RAISE EXCEPTION 'super admin only'; END IF;
  IF _state NOT IN ('enabled','hidden','maintenance','disabled') THEN RAISE EXCEPTION 'invalid state'; END IF;
  IF _key IN ('auth','admin') AND _state <> 'enabled' THEN RAISE EXCEPTION 'critical feature cannot be disabled'; END IF;
  UPDATE public.feature_flags
    SET state = _state,
        maintenance_message = nullif(_maintenance_message,''),
        unavailable_message = nullif(_unavailable_message,''),
        updated_by = auth.uid(),
        updated_at = now()
    WHERE key = _key;
  IF NOT FOUND THEN RAISE EXCEPTION 'unknown feature'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.set_page_visibility(_route_key text, _visible boolean, _nav_visible boolean, _noindex boolean, _unavailable_message text DEFAULT NULL, _publish_at timestamptz DEFAULT NULL, _hide_at timestamptz DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'super_admin') THEN RAISE EXCEPTION 'super admin only'; END IF;
  UPDATE public.page_visibility
    SET visible = _visible,
        nav_visible = _nav_visible,
        noindex = _noindex,
        unavailable_message = nullif(_unavailable_message,''),
        publish_at = _publish_at,
        hide_at = _hide_at,
        updated_by = auth.uid(),
        updated_at = now()
    WHERE route_key = _route_key;
  IF NOT FOUND THEN RAISE EXCEPTION 'unknown page'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.save_announcement(_id uuid, _title_bn text, _title_en text, _body text, _type text, _image_url text, _cta_label text, _cta_link text, _status text, _start_at timestamptz, _end_at timestamptz, _frequency text, _interval_hours integer, _priority integer)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _out uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'super_admin') THEN RAISE EXCEPTION 'super admin only'; END IF;
  IF length(coalesce(_title_bn,'')) < 2 OR length(_title_bn) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  IF _type NOT IN ('info','notice','warning','emergency','maintenance') THEN RAISE EXCEPTION 'invalid type'; END IF;
  IF _status NOT IN ('draft','published','archived') THEN RAISE EXCEPTION 'invalid status'; END IF;
  IF _frequency NOT IN ('once_visitor','once_session','every_visit','interval') THEN RAISE EXCEPTION 'invalid frequency'; END IF;
  IF _id IS NULL THEN
    INSERT INTO public.announcements(title_bn,title_en,body,type,image_url,cta_label,cta_link,status,start_at,end_at,frequency,interval_hours,priority,updated_by)
      VALUES (_title_bn, nullif(_title_en,''), nullif(_body,''), _type, nullif(_image_url,''), nullif(_cta_label,''), nullif(_cta_link,''), _status, _start_at, _end_at, _frequency, _interval_hours, coalesce(_priority,0), auth.uid())
      RETURNING id INTO _out;
  ELSE
    UPDATE public.announcements
      SET title_bn=_title_bn, title_en=nullif(_title_en,''), body=nullif(_body,''), type=_type,
          image_url=nullif(_image_url,''), cta_label=nullif(_cta_label,''), cta_link=nullif(_cta_link,''),
          status=_status, start_at=_start_at, end_at=_end_at, frequency=_frequency,
          interval_hours=_interval_hours, priority=coalesce(_priority,0), updated_by=auth.uid(), updated_at=now()
      WHERE id=_id RETURNING id INTO _out;
    IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  END IF;
  RETURN _out;
END $$;

CREATE OR REPLACE FUNCTION public.delete_question_permanent(_question_id uuid, _reason text, _confirm_text text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _q text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'super_admin') THEN RAISE EXCEPTION 'super admin only'; END IF;
  IF length(coalesce(_reason,'')) < 10 THEN RAISE EXCEPTION 'reason required'; END IF;
  SELECT question INTO _q FROM public.questions WHERE id = _question_id;
  IF _q IS NULL THEN RAISE EXCEPTION 'not found'; END IF;
  IF _confirm_text <> _q THEN RAISE EXCEPTION 'confirmation mismatch'; END IF;
  DELETE FROM public.answers WHERE question_id = _question_id;
  DELETE FROM public.questions WHERE id = _question_id;
  INSERT INTO public.audit_logs(actor_id, action, table_name, record_id, details)
    VALUES (auth.uid(), 'question_permanent_delete', 'questions', _question_id, jsonb_build_object('reason', left(_reason,500)));
END $$;