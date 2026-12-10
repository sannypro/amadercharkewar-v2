CREATE OR REPLACE FUNCTION public.insert_news_candidate(_token uuid,_item jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.news_automation;
BEGIN
 SELECT * INTO s FROM public.news_automation WHERE id=true FOR UPDATE;
 IF s.lease_token IS DISTINCT FROM _token OR s.lease_until IS NULL OR s.lease_until<=now() THEN RETURN NULL; END IF;
 RETURN public.insert_collected_news((_item->>'source')::uuid,_item->>'url',_item->>'title',_item->>'description',NULLIF(_item->>'date','')::timestamptz,(_item->>'score')::integer,NULLIF(_item->>'duplicate','')::uuid,COALESCE((_item->>'sensitive')::boolean,false));
END $$;
REVOKE ALL ON FUNCTION public.insert_news_candidate(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.insert_news_candidate(uuid,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.complete_news_ai(_token uuid,_news_id uuid,_payload jsonb,_error text,_pause text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n public.news; e public.news_editorial;
BEGIN
 PERFORM 1 FROM public.news_automation WHERE id=true AND lease_token=_token FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT * INTO n FROM public.news WHERE id=_news_id FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT * INTO e FROM public.news_editorial WHERE news_id=_news_id FOR UPDATE;
 IF NOT FOUND OR e.processing_token IS DISTINCT FROM _token OR e.processing_state<>'processing' THEN RETURN false; END IF;
 IF NULLIF(_pause,'') IS NOT NULL THEN UPDATE public.news_automation SET paused_reason=left(_pause,100) WHERE id=true; END IF;
 IF n.is_published OR n.archived_at IS NOT NULL OR e.human_edited OR n.workflow_state NOT IN ('draft','failed') THEN
  UPDATE public.news_editorial SET processing_state='skipped',processing_token=NULL,processing_error='Human review or edit preserved' WHERE news_id=_news_id;
  RETURN false;
 END IF;
 IF _payload IS NULL THEN
  UPDATE public.news_editorial SET processing_state='failed',processing_token=NULL,processing_error=left(_error,500) WHERE news_id=_news_id;
  RETURN false;
 END IF;
 IF jsonb_typeof(_payload->'summary') IS DISTINCT FROM 'string' OR length(_payload->>'summary') NOT BETWEEN 1 AND 1200 OR jsonb_typeof(_payload->'keywords') IS DISTINCT FROM 'array' OR jsonb_typeof(_payload->'location_tags') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid AI draft'; END IF;
 UPDATE public.news SET summary=_payload->>'summary',category=NULLIF(left(_payload->>'category',60),''),keywords=ARRAY(SELECT jsonb_array_elements_text(_payload->'keywords')),location_tags=ARRAY(SELECT jsonb_array_elements_text(_payload->'location_tags')),ai_assisted=true,workflow_state='needs_review' WHERE id=_news_id;
 UPDATE public.news_editorial SET processing_state='processed',processing_token=NULL,processing_error=NULL,editorial_notes=left('AI শিরোনাম প্রস্তাব: '||(_payload->>'title')||E'\n'||COALESCE(_payload->>'notes',''),1500) WHERE news_id=_news_id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.complete_news_ai(uuid,uuid,jsonb,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_news_ai(uuid,uuid,jsonb,text,text) TO service_role;