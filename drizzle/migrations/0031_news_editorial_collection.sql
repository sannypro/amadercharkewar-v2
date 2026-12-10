ALTER TABLE public.news ADD COLUMN IF NOT EXISTS summary text, ADD COLUMN IF NOT EXISTS category text, ADD COLUMN IF NOT EXISTS subcategory text, ADD COLUMN IF NOT EXISTS location_tags text[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS keywords text[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS ward_id uuid REFERENCES public.wards(id), ADD COLUMN IF NOT EXISTS village_id uuid REFERENCES public.villages(id), ADD COLUMN IF NOT EXISTS source_name text, ADD COLUMN IF NOT EXISTS source_published_at timestamptz, ADD COLUMN IF NOT EXISTS image_alt text, ADD COLUMN IF NOT EXISTS image_caption text, ADD COLUMN IF NOT EXISTS seo_title text, ADD COLUMN IF NOT EXISTS seo_description text, ADD COLUMN IF NOT EXISTS slug text, ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN IF NOT EXISTS ai_assisted boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS collected boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS workflow_state text NOT NULL DEFAULT 'draft', ADD COLUMN IF NOT EXISTS updated_by uuid;
UPDATE public.news SET slug=id::text, workflow_state=CASE WHEN is_published THEN 'published' ELSE 'draft' END WHERE slug IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS news_slug_unique ON public.news(slug);
CREATE TABLE public.news_sources (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,website_url text NOT NULL UNIQUE,feed_url text,api_url text,source_type text NOT NULL DEFAULT 'local' CHECK(source_type IN ('local','national','official')),status text NOT NULL DEFAULT 'pending' CHECK(status IN ('active','pending','unavailable','disabled','error')),enabled boolean NOT NULL DEFAULT false,permission_confirmed boolean NOT NULL DEFAULT false,permission_notes text,priority integer NOT NULL DEFAULT 50 CHECK(priority BETWEEN 0 AND 100),geography text[] NOT NULL DEFAULT '{}',categories text[] NOT NULL DEFAULT '{}',last_success_at timestamptz,last_test_at timestamptz,last_error text,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.news_sources TO authenticated; GRANT ALL ON public.news_sources TO service_role;
ALTER TABLE public.news_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY news_sources_owner ON public.news_sources FOR ALL TO authenticated USING(public.has_role(auth.uid(),'super_admin')) WITH CHECK(public.has_role(auth.uid(),'super_admin'));
CREATE TABLE public.news_editorial (news_id uuid PRIMARY KEY REFERENCES public.news(id) ON DELETE CASCADE,source_id uuid REFERENCES public.news_sources(id) ON DELETE SET NULL,original_url text UNIQUE,original_title text,original_description text,processing_state text NOT NULL DEFAULT 'unprocessed',editorial_notes text,processing_error text,duplicate_of uuid REFERENCES public.news(id) ON DELETE SET NULL,relevance_score integer NOT NULL DEFAULT 0,sensitive boolean NOT NULL DEFAULT false,human_edited boolean NOT NULL DEFAULT false,approved_by uuid,approved_at timestamptz,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.news_editorial TO authenticated; GRANT ALL ON public.news_editorial TO service_role;
ALTER TABLE public.news_editorial ENABLE ROW LEVEL SECURITY;
CREATE POLICY news_editorial_manage_read ON public.news_editorial FOR SELECT TO authenticated USING(public.has_permission(auth.uid(),'manage_notices'));
CREATE TABLE public.news_automation (id boolean PRIMARY KEY DEFAULT true CHECK(id),daily_limit integer NOT NULL DEFAULT 5 CHECK(daily_limit BETWEEN 1 AND 10),relevance_threshold integer NOT NULL DEFAULT 50 CHECK(relevance_threshold BETWEEN 0 AND 100),area_keywords text[] NOT NULL DEFAULT ARRAY['চরকেওয়ার','চরকেওয়ার','মুন্সিগঞ্জ','মুন্সীগঞ্জ','Munshiganj','Char Kewar'],provider text NOT NULL DEFAULT 'off' CHECK(provider IN ('off','gemini_free')),model text NOT NULL DEFAULT 'gemini-3.5-flash-lite',free_tier_confirmed boolean NOT NULL DEFAULT false,terms_confirmed boolean NOT NULL DEFAULT false,paused_reason text,last_run_at timestamptz,last_result jsonb,lease_token uuid,lease_until timestamptz,budget_day date,candidates_today integer NOT NULL DEFAULT 0,ai_requests_today integer NOT NULL DEFAULT 0);
GRANT SELECT,INSERT,UPDATE ON public.news_automation TO authenticated; GRANT ALL ON public.news_automation TO service_role;
ALTER TABLE public.news_automation ENABLE ROW LEVEL SECURITY;
CREATE POLICY news_automation_owner ON public.news_automation FOR ALL TO authenticated USING(public.has_role(auth.uid(),'super_admin')) WITH CHECK(public.has_role(auth.uid(),'super_admin'));
CREATE TABLE public.news_redirects (old_slug text PRIMARY KEY,news_id uuid NOT NULL REFERENCES public.news(id) ON DELETE CASCADE);
GRANT SELECT ON public.news_redirects TO anon,authenticated; GRANT ALL ON public.news_redirects TO service_role;
ALTER TABLE public.news_redirects ENABLE ROW LEVEL SECURITY;
CREATE POLICY news_redirects_published ON public.news_redirects FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.news n WHERE n.id=news_id AND n.is_published));
DROP POLICY IF EXISTS "staff write" ON public.news;
DROP POLICY IF EXISTS "public published" ON public.news;
CREATE POLICY news_public_read ON public.news FOR SELECT TO anon,authenticated USING(is_published AND archived_at IS NULL);
CREATE POLICY news_staff_read ON public.news FOR SELECT TO authenticated USING(public.has_permission(auth.uid(),'manage_notices'));
CREATE POLICY news_staff_insert ON public.news FOR INSERT TO authenticated WITH CHECK(public.has_permission(auth.uid(),'manage_notices') AND public.has_permission(auth.uid(),'create'));
CREATE POLICY news_staff_update ON public.news FOR UPDATE TO authenticated USING(public.has_permission(auth.uid(),'manage_notices') AND public.has_permission(auth.uid(),'edit')) WITH CHECK(public.has_permission(auth.uid(),'manage_notices') AND public.has_permission(auth.uid(),'edit'));
CREATE POLICY news_owner_delete ON public.news FOR DELETE TO authenticated USING(public.has_role(auth.uid(),'super_admin'));
CREATE OR REPLACE FUNCTION public.guard_news_editorial() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' THEN NEW.updated_at=now(); NEW.updated_by=auth.uid(); END IF;
 IF NEW.slug IS NULL OR trim(NEW.slug)='' THEN NEW.slug=NEW.id::text; END IF;
 IF length(NEW.title)>500 OR trim(NEW.title)='' THEN RAISE EXCEPTION 'Invalid news title'; END IF;
 IF NEW.workflow_state NOT IN ('collected','processing','draft','needs_review','approved','published','unpublished','rejected','failed') THEN RAISE EXCEPTION 'Invalid news status'; END IF;
 IF TG_OP='UPDATE' AND (OLD.collected OR OLD.ai_assisted) THEN NEW.collected=OLD.collected; NEW.ai_assisted=OLD.ai_assisted OR NEW.ai_assisted; END IF;
 IF NEW.is_published AND (TG_OP='INSERT' OR NOT OLD.is_published) THEN
  IF (NEW.collected OR NEW.ai_assisted) AND NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'Owner approval required for collected news'; END IF;
  IF NOT public.has_role(auth.uid(),'super_admin') AND NOT (public.has_permission(auth.uid(),'manage_notices') AND public.has_permission(auth.uid(),'publish')) THEN RAISE EXCEPTION 'Publish permission required'; END IF;
  IF TG_OP='INSERT' OR NOT OLD.is_published THEN NEW.published_at=now(); END IF;
  UPDATE public.news_editorial SET approved_by=auth.uid(),approved_at=now() WHERE news_id=NEW.id;
 END IF;
 IF TG_OP='UPDATE' AND OLD.is_published AND NOT NEW.is_published AND NOT(public.has_role(auth.uid(),'super_admin') OR (public.has_permission(auth.uid(),'manage_notices') AND public.has_permission(auth.uid(),'unpublish'))) THEN RAISE EXCEPTION 'Unpublish permission required'; END IF;
 IF NEW.is_published THEN NEW.workflow_state='published'; ELSIF TG_OP='UPDATE' AND OLD.is_published THEN NEW.workflow_state='unpublished'; END IF;
 IF TG_OP='UPDATE' THEN
  IF OLD.is_published AND NEW.is_published THEN NEW.published_at=OLD.published_at; END IF;
  IF OLD.slug IS DISTINCT FROM NEW.slug THEN INSERT INTO public.news_redirects(old_slug,news_id) VALUES(OLD.slug,OLD.id) ON CONFLICT(old_slug) DO UPDATE SET news_id=EXCLUDED.news_id; END IF;
  IF auth.uid() IS NOT NULL THEN UPDATE public.news_editorial SET human_edited=true WHERE news_id=NEW.id; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_news_editorial BEFORE INSERT OR UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.guard_news_editorial();
CREATE TRIGGER audit_news_editorial AFTER INSERT OR UPDATE OR DELETE ON public.news FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_news_sources AFTER INSERT OR UPDATE OR DELETE ON public.news_sources FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE OR REPLACE FUNCTION public.acquire_news_run(_token uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s public.news_automation; BEGIN
 SELECT * INTO s FROM public.news_automation WHERE id=true FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Automation settings missing'; END IF;
 IF s.lease_until>now() OR s.last_run_at>now()-interval '5 minutes' THEN RETURN NULL; END IF;
 UPDATE public.news_automation SET lease_token=_token,lease_until=now()+interval '5 minutes',last_run_at=now(),budget_day=(now() AT TIME ZONE 'Asia/Dhaka')::date,candidates_today=CASE WHEN budget_day=(now() AT TIME ZONE 'Asia/Dhaka')::date THEN candidates_today ELSE 0 END,ai_requests_today=CASE WHEN budget_day=(now() AT TIME ZONE 'Asia/Dhaka')::date THEN ai_requests_today ELSE 0 END WHERE id=true RETURNING * INTO s;
 RETURN to_jsonb(s);
END $$;
REVOKE ALL ON FUNCTION public.acquire_news_run(uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.acquire_news_run(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.finish_news_run(_token uuid,_result jsonb,_count integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN UPDATE public.news_automation SET last_result=_result,candidates_today=candidates_today+greatest(0,_count),lease_token=NULL,lease_until=NULL WHERE id=true AND lease_token=_token; END $$;
REVOKE ALL ON FUNCTION public.finish_news_run(uuid,jsonb,integer) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.finish_news_run(uuid,jsonb,integer) TO service_role;
CREATE OR REPLACE FUNCTION public.insert_collected_news(_source uuid,_url text,_title text,_description text,_date timestamptz,_score integer,_duplicate uuid,_sensitive boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE nid uuid; BEGIN
 IF EXISTS(SELECT 1 FROM public.news_editorial WHERE original_url=_url) THEN RETURN NULL; END IF;
 INSERT INTO public.news(title,source_name,source_url,source_published_at,collected,is_published,workflow_state) SELECT left(_title,500),name,_url,_date,true,false,'draft' FROM public.news_sources WHERE id=_source RETURNING id INTO nid;
 INSERT INTO public.news_editorial(news_id,source_id,original_url,original_title,original_description,relevance_score,duplicate_of,sensitive) VALUES(nid,_source,_url,_title,left(_description,1500),_score,_duplicate,_sensitive);
 RETURN nid;
END $$;
REVOKE ALL ON FUNCTION public.insert_collected_news(uuid,text,text,text,timestamptz,integer,uuid,boolean) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.insert_collected_news(uuid,text,text,text,timestamptz,integer,uuid,boolean) TO service_role;