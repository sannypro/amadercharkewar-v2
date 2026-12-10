ALTER TABLE public.news_editorial ADD COLUMN IF NOT EXISTS processing_token uuid, ADD COLUMN IF NOT EXISTS processing_started_at timestamptz, ADD COLUMN IF NOT EXISTS processing_attempts integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS news_editorial_pending_idx ON public.news_editorial(processing_state,created_at) WHERE NOT human_edited;
CREATE OR REPLACE FUNCTION public.acquire_news_run(_token uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.news_automation; today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
BEGIN
 SELECT * INTO s FROM public.news_automation WHERE id=true FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Automation settings missing'; END IF;
 IF s.lease_until>now() OR s.last_run_at>now()-interval '5 minutes' THEN RETURN NULL; END IF;
 UPDATE public.news_automation SET lease_token=_token,lease_until=now()+interval '5 minutes',last_run_at=now(),budget_day=today,candidates_today=CASE WHEN budget_day=today THEN candidates_today ELSE 0 END,ai_requests_today=CASE WHEN budget_day=today THEN ai_requests_today ELSE 0 END,paused_reason=CASE WHEN budget_day IS DISTINCT FROM today AND paused_reason='quota' THEN NULL ELSE paused_reason END WHERE id=true RETURNING * INTO s;
 RETURN to_jsonb(s);
END $$;
CREATE OR REPLACE FUNCTION public.finish_news_run(_token uuid,_result jsonb,_count integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN UPDATE public.news_automation SET last_result=_result,lease_token=NULL,lease_until=NULL WHERE id=true AND lease_token=_token; END $$;
CREATE OR REPLACE FUNCTION public.insert_collected_news(_source uuid,_url text,_title text,_description text,_date timestamptz,_score integer,_duplicate uuid,_sensitive boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE nid uuid; s public.news_automation; source_name text;
BEGIN
 SELECT * INTO s FROM public.news_automation WHERE id=true FOR UPDATE;
 IF s.lease_until IS NULL OR s.lease_until<=now() OR s.candidates_today>=s.daily_limit THEN RETURN NULL; END IF;
 SELECT name INTO source_name FROM public.news_sources WHERE id=_source AND enabled AND permission_confirmed AND status IN ('active','unavailable');
 IF source_name IS NULL THEN RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM public.news_editorial WHERE original_url=_url) OR EXISTS(SELECT 1 FROM public.news WHERE source_url=_url) THEN RETURN NULL; END IF;
 INSERT INTO public.news(title,source_name,source_url,source_published_at,collected,is_published,workflow_state) VALUES(left(_title,500),source_name,_url,_date,true,false,'draft') RETURNING id INTO nid;
 INSERT INTO public.news_editorial(news_id,source_id,original_url,original_title,original_description,relevance_score,duplicate_of,sensitive) VALUES(nid,_source,_url,_title,left(_description,1500),_score,_duplicate,_sensitive);
 UPDATE public.news_automation SET candidates_today=candidates_today+1 WHERE id=true;
 RETURN nid;
END $$;
CREATE OR REPLACE FUNCTION public.claim_news_ai(_token uuid,_news_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.news_automation; n public.news; e public.news_editorial;
BEGIN
 SELECT * INTO s FROM public.news_automation WHERE id=true FOR UPDATE;
 IF s.lease_token IS DISTINCT FROM _token OR s.lease_until<=now() OR s.provider<>'gemini_free' OR NOT s.free_tier_confirmed OR NOT s.terms_confirmed OR s.paused_reason IS NOT NULL OR s.ai_requests_today>=s.daily_limit THEN RETURN false; END IF;
 SELECT * INTO n FROM public.news WHERE id=_news_id FOR UPDATE;
 IF NOT FOUND OR n.is_published OR n.archived_at IS NOT NULL OR n.workflow_state NOT IN ('draft','failed') THEN RETURN false; END IF;
 SELECT * INTO e FROM public.news_editorial WHERE news_id=_news_id FOR UPDATE;
 IF NOT FOUND OR e.human_edited OR e.duplicate_of IS NOT NULL OR e.processing_state<>'unprocessed' THEN RETURN false; END IF;
 UPDATE public.news_editorial SET processing_state='processing',processing_token=_token,processing_started_at=now(),processing_attempts=processing_attempts+1,processing_error=NULL WHERE news_id=_news_id;
 UPDATE public.news_automation SET ai_requests_today=ai_requests_today+1 WHERE id=true;
 RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.complete_news_ai(_token uuid,_news_id uuid,_payload jsonb,_error text,_pause text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n public.news; e public.news_editorial;
BEGIN
 SELECT * INTO n FROM public.news WHERE id=_news_id FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT * INTO e FROM public.news_editorial WHERE news_id=_news_id FOR UPDATE;
 IF NOT FOUND OR e.processing_token IS DISTINCT FROM _token OR e.processing_state<>'processing' THEN RETURN false; END IF;
 IF _pause IS NOT NULL THEN UPDATE public.news_automation SET paused_reason=left(_pause,100) WHERE id=true AND lease_token=_token; END IF;
 IF n.is_published OR n.archived_at IS NOT NULL OR e.human_edited OR n.workflow_state NOT IN ('draft','failed') THEN
  UPDATE public.news_editorial SET processing_state='skipped',processing_token=NULL,processing_error='Human review or edit preserved' WHERE news_id=_news_id;
  RETURN false;
 END IF;
 IF _payload IS NULL THEN
  UPDATE public.news_editorial SET processing_state='failed',processing_token=NULL,processing_error=left(_error,500) WHERE news_id=_news_id;
  RETURN false;
 END IF;
 IF jsonb_typeof(_payload->'summary')<>'string' OR length(_payload->>'summary') NOT BETWEEN 1 AND 1200 OR jsonb_typeof(_payload->'keywords')<>'array' OR jsonb_typeof(_payload->'location_tags')<>'array' THEN RAISE EXCEPTION 'Invalid AI draft'; END IF;
 UPDATE public.news SET summary=_payload->>'summary',category=NULLIF(left(_payload->>'category',60),''),keywords=ARRAY(SELECT jsonb_array_elements_text(_payload->'keywords')),location_tags=ARRAY(SELECT jsonb_array_elements_text(_payload->'location_tags')),ai_assisted=true,workflow_state='needs_review' WHERE id=_news_id;
 UPDATE public.news_editorial SET processing_state='processed',processing_token=NULL,processing_error=NULL,editorial_notes=left('AI শিরোনাম প্রস্তাব: '||(_payload->>'title')||E'\n'||COALESCE(_payload->>'notes',''),1500) WHERE news_id=_news_id;
 RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.retry_news_ai(_news_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n public.news;
BEGIN
 IF NOT public.has_role((select auth.uid()),'super_admin') THEN RAISE EXCEPTION 'Only Super Admin may retry'; END IF;
 SELECT * INTO n FROM public.news WHERE id=_news_id FOR UPDATE;
 IF NOT FOUND OR n.is_published OR n.archived_at IS NOT NULL OR n.workflow_state NOT IN ('draft','failed') THEN RETURN false; END IF;
 UPDATE public.news_editorial SET processing_state='unprocessed',processing_token=NULL,processing_error=NULL WHERE news_id=_news_id AND NOT human_edited AND duplicate_of IS NULL AND (processing_state='failed' OR (processing_state='processing' AND processing_started_at<now()-interval '5 minutes'));
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.claim_news_ai(uuid,uuid),public.complete_news_ai(uuid,uuid,jsonb,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_news_ai(uuid,uuid),public.complete_news_ai(uuid,uuid,jsonb,text,text) TO service_role;
REVOKE ALL ON FUNCTION public.retry_news_ai(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.retry_news_ai(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.acquire_news_run(uuid),public.finish_news_run(uuid,jsonb,integer),public.insert_collected_news(uuid,text,text,text,timestamptz,integer,uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_news_run(uuid),public.finish_news_run(uuid,jsonb,integer),public.insert_collected_news(uuid,text,text,text,timestamptz,integer,uuid,boolean) TO service_role;