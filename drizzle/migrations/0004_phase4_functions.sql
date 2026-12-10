
-- ============ SUBMIT COMPLAINT v2 (adds email; old signature still works) ============
CREATE OR REPLACE FUNCTION public.submit_complaint(_title text, _description text, _category text, _village_id uuid, _location text, _wants_public boolean, _is_anonymous boolean, _name text, _phone text, _pin text, _email text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _tn text; _id uuid; _ward uuid;
BEGIN
  IF length(coalesce(_title,'')) < 5 OR length(_title) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  IF length(coalesce(_description,'')) < 20 OR length(_description) > 5000 THEN RAISE EXCEPTION 'invalid description'; END IF;
  IF _pin !~ '^[0-9]{4,8}$' THEN RAISE EXCEPTION 'invalid pin'; END IF;
  IF _email IS NOT NULL AND _email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'invalid email'; END IF;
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
      left(_email,200), crypt(_pin, gen_salt('bf')));
  RETURN _tn;
END $$;

-- ============ TRACK COMPLAINT v2 (PIN lockout + richer payload) ============
CREATE OR REPLACE FUNCTION public.track_complaint(_tracking_no text, _pin text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.complaints; p public.complaint_private;
BEGIN
  SELECT * INTO c FROM public.complaints WHERE tracking_no = upper(trim(_tracking_no)) AND deleted_at IS NULL;
  IF c.id IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO p FROM public.complaint_private WHERE complaint_id = c.id;
  IF p.pin_locked_until IS NOT NULL AND p.pin_locked_until > now() THEN RETURN NULL; END IF;
  IF p.pin_hash <> crypt(_pin, p.pin_hash) THEN
    UPDATE public.complaint_private
      SET failed_pin_attempts = failed_pin_attempts + 1,
          pin_locked_until = CASE WHEN failed_pin_attempts + 1 >= 5 THEN now() + interval '15 minutes' ELSE NULL END
      WHERE complaint_id = c.id;
    RETURN NULL;
  END IF;
  IF p.failed_pin_attempts > 0 THEN
    UPDATE public.complaint_private SET failed_pin_attempts = 0, pin_locked_until = NULL WHERE complaint_id = c.id;
  END IF;
  RETURN jsonb_build_object(
    'tracking_no', c.tracking_no, 'title', c.title, 'status', c.status, 'status_note', c.status_note,
    'created_at', c.created_at, 'is_published', c.is_published, 'category', c.category,
    'village', (SELECT name_bn FROM public.villages WHERE id = c.village_id),
    'ward', (SELECT number FROM public.wards WHERE id = c.ward_id),
    'has_feedback', EXISTS (SELECT 1 FROM public.complaint_feedback f WHERE f.complaint_id = c.id),
    'history', (SELECT coalesce(jsonb_agg(jsonb_build_object('status',u.status,'note',u.note,'created_at',u.created_at) ORDER BY u.created_at),'[]'::jsonb) FROM public.complaint_updates u WHERE u.complaint_id = c.id),
    'messages', (SELECT coalesce(jsonb_agg(jsonb_build_object('sender_type',m.sender_type,'body',m.body,'created_at',m.created_at) ORDER BY m.created_at),'[]'::jsonb) FROM public.complaint_messages m WHERE m.complaint_id = c.id)
  );
END $$;

-- ============ LINK GUEST COMPLAINT TO ACCOUNT ============
CREATE OR REPLACE FUNCTION public.link_complaint(_tracking_no text, _pin text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.complaints; p public.complaint_private;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT * INTO c FROM public.complaints WHERE tracking_no = upper(trim(_tracking_no)) AND deleted_at IS NULL;
  IF c.id IS NULL THEN RETURN false; END IF;
  SELECT * INTO p FROM public.complaint_private WHERE complaint_id = c.id;
  IF p.pin_locked_until IS NOT NULL AND p.pin_locked_until > now() THEN RETURN false; END IF;
  IF p.pin_hash <> crypt(_pin, p.pin_hash) THEN
    UPDATE public.complaint_private
      SET failed_pin_attempts = failed_pin_attempts + 1,
          pin_locked_until = CASE WHEN failed_pin_attempts + 1 >= 5 THEN now() + interval '15 minutes' ELSE NULL END
      WHERE complaint_id = c.id;
    RETURN false;
  END IF;
  IF c.citizen_id IS NOT NULL AND c.citizen_id <> auth.uid() THEN RETURN false; END IF;
  UPDATE public.complaints SET citizen_id = auth.uid() WHERE id = c.id;
  UPDATE public.complaint_private SET failed_pin_attempts = 0, pin_locked_until = NULL WHERE complaint_id = c.id;
  INSERT INTO public.audit_logs(actor_id, action, table_name, record_id, details)
    VALUES (auth.uid(), 'LINK_COMPLAINT', 'complaints', c.id, jsonb_build_object('tracking_no', c.tracking_no));
  RETURN true;
END $$;

-- ============ POST MESSAGE: citizen/guest path (tracking + PIN) ============
CREATE OR REPLACE FUNCTION public.post_complaint_message(_tracking_no text, _pin text, _body text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.complaints; p public.complaint_private;
BEGIN
  IF length(coalesce(_body,'')) < 1 OR length(_body) > 2000 THEN RAISE EXCEPTION 'invalid message'; END IF;
  SELECT * INTO c FROM public.complaints WHERE tracking_no = upper(trim(_tracking_no)) AND deleted_at IS NULL;
  IF c.id IS NULL THEN RETURN false; END IF;
  SELECT * INTO p FROM public.complaint_private WHERE complaint_id = c.id;
  IF p.pin_locked_until IS NOT NULL AND p.pin_locked_until > now() THEN RETURN false; END IF;
  -- Allow when the PIN matches OR the signed-in citizen owns the complaint
  IF p.pin_hash <> crypt(_pin, p.pin_hash) AND NOT (auth.uid() IS NOT NULL AND c.citizen_id = auth.uid()) THEN RETURN false; END IF;
  INSERT INTO public.complaint_messages(complaint_id, sender_id, sender_type, body)
    VALUES (c.id, auth.uid(), 'citizen', left(_body, 2000));
  RETURN true;
END $$;

-- ============ POST MESSAGE: staff path ============
CREATE OR REPLACE FUNCTION public.post_staff_message(_complaint_id uuid, _body text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _type text;
BEGIN
  IF auth.uid() IS NULL OR NOT is_staff(auth.uid()) THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF length(coalesce(_body,'')) < 1 OR length(_body) > 2000 THEN RAISE EXCEPTION 'invalid message'; END IF;
  _type := CASE
    WHEN has_role(auth.uid(),'super_admin') THEN 'super_admin'
    WHEN has_role(auth.uid(),'complaint_reviewer') THEN 'reviewer'
    ELSE 'moderator' END;
  INSERT INTO public.complaint_messages(complaint_id, sender_id, sender_type, body)
    VALUES (_complaint_id, auth.uid(), _type, left(_body, 2000));
  RETURN true;
END $$;

-- ============ SUBMIT FEEDBACK (PIN or owner account; resolved complaints only) ============
CREATE OR REPLACE FUNCTION public.submit_feedback(_tracking_no text, _pin text, _rating int, _resolution_satisfied boolean, _communication_rating int, _feedback text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.complaints; p public.complaint_private;
BEGIN
  IF _rating NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'invalid rating'; END IF;
  SELECT * INTO c FROM public.complaints WHERE tracking_no = upper(trim(_tracking_no)) AND deleted_at IS NULL;
  IF c.id IS NULL OR c.status <> 'resolved' THEN RETURN false; END IF;
  SELECT * INTO p FROM public.complaint_private WHERE complaint_id = c.id;
  IF p.pin_hash <> crypt(_pin, p.pin_hash) AND NOT (auth.uid() IS NOT NULL AND c.citizen_id = auth.uid()) THEN RETURN false; END IF;
  INSERT INTO public.complaint_feedback(complaint_id, rating, resolution_satisfied, communication_rating, feedback)
    VALUES (c.id, _rating, _resolution_satisfied, _communication_rating, left(coalesce(_feedback,''), 1000))
    ON CONFLICT (complaint_id) DO NOTHING;
  RETURN true;
END $$;

-- ============ NOTIFICATION HELPERS ============
CREATE OR REPLACE FUNCTION public.notify_role(_role public.app_role, _type text, _title text, _body text, _link text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications(user_id, type, title, body, link)
    SELECT ur.user_id, _type, _title, _body, _link FROM public.user_roles ur WHERE ur.role = _role;
END $$;

CREATE OR REPLACE FUNCTION public.notify_user(_user_id uuid, _type text, _title text, _body text, _link text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user_id IS NOT NULL THEN
    INSERT INTO public.notifications(user_id, type, title, body, link) VALUES (_user_id, _type, _title, _body, _link);
  END IF;
END $$;

-- New complaint → super admin + moderators + reviewers
CREATE OR REPLACE FUNCTION public.notify_new_complaint()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM notify_role('super_admin','complaint_new','নতুন অভিযোগ জমা', NEW.title, '/admin');
  PERFORM notify_role('moderator','complaint_new','নতুন অভিযোগ জমা', NEW.title, '/admin');
  PERFORM notify_role('complaint_reviewer','complaint_new','নতুন অভিযোগ জমা', NEW.title, '/admin');
  RETURN NEW;
END $$;
CREATE TRIGGER notify_on_complaint AFTER INSERT ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.notify_new_complaint();

-- Status change → complaint owner
CREATE OR REPLACE FUNCTION public.notify_status_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.citizen_id IS NOT NULL THEN
    PERFORM notify_user(NEW.citizen_id, 'complaint_status', 'অভিযোগের অবস্থা পরিবর্তন', NEW.tracking_no || ': ' || NEW.status::text, '/my');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_on_status AFTER UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.notify_status_change();

-- New message → other side
CREATE OR REPLACE FUNCTION public.notify_new_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.complaints;
BEGIN
  SELECT * INTO c FROM public.complaints WHERE id = NEW.complaint_id;
  IF NEW.sender_type = 'citizen' THEN
    PERFORM notify_role('super_admin','message_new','অভিযোগে নতুন বার্তা', c.tracking_no, '/admin');
    IF c.assigned_to IS NOT NULL THEN PERFORM notify_user(c.assigned_to,'message_new','অভিযোগে নতুন বার্তা', c.tracking_no, '/admin'); END IF;
  ELSIF c.citizen_id IS NOT NULL THEN
    PERFORM notify_user(c.citizen_id, 'message_new', 'আপনার অভিযোগে প্রশাসনের বার্তা', c.tracking_no, '/my');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_on_message AFTER INSERT ON public.complaint_messages FOR EACH ROW EXECUTE FUNCTION public.notify_new_message();

-- New review recommendation → super admin
CREATE OR REPLACE FUNCTION public.notify_new_review()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM notify_role('super_admin','review_new','নতুন পর্যালোচনা সুপারিশ', NEW.recommendation, '/admin');
  RETURN NEW;
END $$;
CREATE TRIGGER notify_on_review AFTER INSERT ON public.complaint_reviews FOR EACH ROW EXECUTE FUNCTION public.notify_new_review();

-- New question → super admin + editors + moderators
CREATE OR REPLACE FUNCTION public.notify_new_question()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM notify_role('super_admin','question_new','নতুন নাগরিক প্রশ্ন', left(NEW.question, 80), '/admin');
  PERFORM notify_role('moderator','question_new','নতুন নাগরিক প্রশ্ন', left(NEW.question, 80), '/admin');
  RETURN NEW;
END $$;
CREATE TRIGGER notify_on_question AFTER INSERT ON public.questions FOR EACH ROW EXECUTE FUNCTION public.notify_new_question();

-- ============ FINAL DECISION GUARD (extends publish guard) ============
CREATE OR REPLACE FUNCTION public.guard_complaint_publish()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'super_admin') THEN
    IF NEW.is_published IS DISTINCT FROM OLD.is_published THEN
      RAISE EXCEPTION 'only super admin can publish or unpublish complaints';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('resolved','rejected') THEN
      RAISE EXCEPTION 'only super admin can make the final decision';
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- ============ NEW USERS GET resident ROLE ONLY ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id, email) VALUES (new.id, new.email) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles(user_id, role) VALUES (new.id, 'resident') ON CONFLICT DO NOTHING;
  RETURN new;
END $$;
