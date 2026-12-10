CREATE OR REPLACE FUNCTION public.save_announcement(_id uuid DEFAULT NULL, _title_bn text DEFAULT NULL, _title_en text DEFAULT NULL, _body text DEFAULT NULL, _type text DEFAULT 'info', _image_url text DEFAULT NULL, _cta_label text DEFAULT NULL, _cta_link text DEFAULT NULL, _status text DEFAULT 'draft', _start_at timestamptz DEFAULT NULL, _end_at timestamptz DEFAULT NULL, _frequency text DEFAULT 'once_visitor', _interval_hours integer DEFAULT NULL, _priority integer DEFAULT 0)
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