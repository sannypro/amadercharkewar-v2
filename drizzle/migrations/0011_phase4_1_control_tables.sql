CREATE TABLE public.feature_flags (
  key text PRIMARY KEY,
  label_bn text NOT NULL,
  description text,
  state text NOT NULL DEFAULT 'enabled',
  maintenance_message text,
  unavailable_message text,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.feature_flags TO anon, authenticated;
GRANT ALL ON public.feature_flags TO service_role;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Feature flags are publicly readable" ON public.feature_flags FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER feature_flags_audit AFTER INSERT OR UPDATE OR DELETE ON public.feature_flags FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

CREATE TABLE public.page_visibility (
  route_key text PRIMARY KEY,
  title_bn text NOT NULL,
  visible boolean NOT NULL DEFAULT true,
  nav_visible boolean NOT NULL DEFAULT true,
  noindex boolean NOT NULL DEFAULT false,
  unavailable_message text,
  publish_at timestamptz,
  hide_at timestamptz,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.page_visibility TO anon, authenticated;
GRANT ALL ON public.page_visibility TO service_role;
ALTER TABLE public.page_visibility ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Page visibility is publicly readable" ON public.page_visibility FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER page_visibility_audit AFTER INSERT OR UPDATE OR DELETE ON public.page_visibility FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bn text NOT NULL,
  title_en text,
  body text,
  type text NOT NULL DEFAULT 'info',
  image_url text,
  cta_label text,
  cta_link text,
  status text NOT NULL DEFAULT 'draft',
  start_at timestamptz,
  end_at timestamptz,
  frequency text NOT NULL DEFAULT 'once_visitor',
  interval_hours integer,
  priority integer NOT NULL DEFAULT 0,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.announcements TO anon, authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published in-schedule announcements are public" ON public.announcements FOR SELECT TO anon
  USING (status = 'published' AND (start_at IS NULL OR start_at <= now()) AND (end_at IS NULL OR end_at >= now()));
CREATE POLICY "Staff can read all announcements" ON public.announcements FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));
CREATE TRIGGER announcements_audit AFTER INSERT OR UPDATE OR DELETE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();