
-- New role values (used by later seeds/policies, not referenced in this migration)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'content_editor';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'complaint_reviewer';

-- ============ PAGES (dynamic CMS) ============
CREATE TABLE public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title_bn text NOT NULL,
  title_en text,
  blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  seo_title text,
  seo_description text,
  og_image text,
  created_by uuid,
  updated_by uuid,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pages TO authenticated;
GRANT ALL ON public.pages TO service_role;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pages public published" ON public.pages FOR SELECT USING (status = 'published' OR is_staff(auth.uid()));
CREATE POLICY "pages staff write" ON public.pages FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'editor'))
  WITH CHECK (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'editor'));

-- ============ HOMEPAGE SECTIONS ============
CREATE TABLE public.homepage_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  heading text,
  body text,
  image_url text,
  cta_label text,
  cta_link text,
  sort_order int NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.homepage_sections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.homepage_sections TO authenticated;
GRANT ALL ON public.homepage_sections TO service_role;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sections public enabled" ON public.homepage_sections FOR SELECT USING (enabled OR is_staff(auth.uid()));
CREATE POLICY "sections staff write" ON public.homepage_sections FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'editor'))
  WITH CHECK (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'editor'));

-- ============ MENU ITEMS ============
CREATE TABLE public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  url text NOT NULL,
  parent_id uuid REFERENCES public.menu_items(id) ON DELETE SET NULL,
  sort_order int NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  location text NOT NULL DEFAULT 'both' CHECK (location IN ('desktop','mobile','both')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.menu_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT ALL ON public.menu_items TO service_role;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "menu public enabled" ON public.menu_items FOR SELECT USING (enabled OR is_staff(auth.uid()));
CREATE POLICY "menu staff write" ON public.menu_items FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'editor'))
  WITH CHECK (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'editor'));

-- ============ MEDIA LIBRARY METADATA ============
CREATE TABLE public.media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket text NOT NULL DEFAULT 'media',
  path text NOT NULL UNIQUE,
  title text,
  alt_text text,
  category text,
  file_size bigint,
  mime_type text,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.media TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO authenticated;
GRANT ALL ON public.media TO service_role;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "media public read" ON public.media FOR SELECT USING (true);
CREATE POLICY "media staff write" ON public.media FOR ALL TO authenticated
  USING (is_staff(auth.uid())) WITH CHECK (is_staff(auth.uid()));

-- ============ ADMIN INVITES ============
CREATE TABLE public.admin_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role public.app_role NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','revoked')),
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_invites TO authenticated;
GRANT ALL ON public.admin_invites TO service_role;
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "invites super admin all" ON public.admin_invites FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin')) WITH CHECK (has_role(auth.uid(), 'super_admin'));

-- ============ ROLE PERMISSIONS ============
CREATE TABLE public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL,
  permission text NOT NULL,
  UNIQUE (role, permission)
);
GRANT SELECT ON public.role_permissions TO authenticated;
GRANT ALL ON public.role_permissions TO service_role;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "perms readable" ON public.role_permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "perms super admin write" ON public.role_permissions FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin')) WITH CHECK (has_role(auth.uid(), 'super_admin'));

-- ============ CONTENT VERSIONS ============
CREATE TABLE public.content_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  snapshot jsonb NOT NULL,
  action text NOT NULL,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX content_versions_record_idx ON public.content_versions (table_name, record_id, created_at DESC);
GRANT SELECT ON public.content_versions TO authenticated;
GRANT ALL ON public.content_versions TO service_role;
ALTER TABLE public.content_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "versions staff read" ON public.content_versions FOR SELECT TO authenticated USING (is_staff(auth.uid()));

-- ============ EXTEND EXISTING TABLES (additive) ============
ALTER TABLE public.representatives ADD COLUMN IF NOT EXISTS term_start date;
ALTER TABLE public.representatives ADD COLUMN IF NOT EXISTS term_end date;
ALTER TABLE public.representatives ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'current';
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS featured_image text;
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;
ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS featured_image text;
ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS archived_at timestamptz;

-- ============ PERMISSION FUNCTION ============
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.has_role(_user_id, 'super_admin') THEN true
  ELSE EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role = ur.role
    WHERE ur.user_id = _user_id AND rp.permission = _permission
  ) END
$$;

-- ============ VERSION SNAPSHOT TRIGGER ============
CREATE OR REPLACE FUNCTION public.save_content_version()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.content_versions (table_name, record_id, snapshot, action, actor_id)
  VALUES (TG_TABLE_NAME, OLD.id, to_jsonb(OLD), TG_OP, auth.uid());
  RETURN NEW;
END $$;

CREATE TRIGGER pages_version BEFORE UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.save_content_version();
CREATE TRIGGER sections_version BEFORE UPDATE ON public.homepage_sections FOR EACH ROW EXECUTE FUNCTION public.save_content_version();
CREATE TRIGGER news_version BEFORE UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.save_content_version();
CREATE TRIGGER notices_version BEFORE UPDATE ON public.notices FOR EACH ROW EXECUTE FUNCTION public.save_content_version();

-- ============ COMPLAINT PUBLISH GUARD ============
-- Only super_admin may change is_published on complaints; reviewers can never publish.
CREATE OR REPLACE FUNCTION public.guard_complaint_publish()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_published IS DISTINCT FROM OLD.is_published
     AND auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'super_admin') THEN
    RAISE EXCEPTION 'only super admin can publish or unpublish complaints';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER complaints_publish_guard BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.guard_complaint_publish();

-- ============ AUDIT TRIGGERS ON NEW TABLES ============
CREATE TRIGGER audit_pages AFTER INSERT OR UPDATE OR DELETE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_sections AFTER INSERT OR UPDATE OR DELETE ON public.homepage_sections FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_menu AFTER INSERT OR UPDATE OR DELETE ON public.menu_items FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_media AFTER INSERT OR UPDATE OR DELETE ON public.media FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_invites AFTER INSERT OR UPDATE OR DELETE ON public.admin_invites FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_perms AFTER INSERT OR UPDATE OR DELETE ON public.role_permissions FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_reps AFTER INSERT OR UPDATE OR DELETE ON public.representatives FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

-- ============ UPDATED_AT TRIGGERS ============
CREATE TRIGGER touch_pages BEFORE UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_sections BEFORE UPDATE ON public.homepage_sections FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_menu BEFORE UPDATE ON public.menu_items FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ STORAGE POLICIES FOR media BUCKET ============
CREATE POLICY "media staff read files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'media' AND is_staff(auth.uid()));
CREATE POLICY "media staff upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'media' AND is_staff(auth.uid()));
CREATE POLICY "media staff update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'media' AND is_staff(auth.uid()));
CREATE POLICY "media staff delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'media' AND is_staff(auth.uid()));
