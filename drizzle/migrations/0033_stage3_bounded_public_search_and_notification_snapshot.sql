CREATE INDEX IF NOT EXISTS audit_logs_created_at_id_idx ON public.audit_logs (created_at DESC, id DESC);

CREATE OR REPLACE FUNCTION public.notification_snapshot()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT jsonb_build_object(
  'items', COALESCE((SELECT jsonb_agg(n ORDER BY n.created_at DESC, n.id DESC) FROM (
   SELECT id,type,title,body,link,read_at,created_at FROM public.notifications
   WHERE user_id = (SELECT auth.uid()) ORDER BY created_at DESC,id DESC LIMIT 50
  ) n), '[]'::jsonb),
  'unread', (SELECT count(*) FROM public.notifications WHERE user_id = (SELECT auth.uid()) AND read_at IS NULL)
 );
$$;
REVOKE ALL ON FUNCTION public.notification_snapshot() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notification_snapshot() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.search_published_content(_query text, _page integer DEFAULT 1)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 WITH needle AS (SELECT lower(normalize(btrim(coalesce(_query,'')), NFC)) AS q),
 hits AS (
  SELECT 'v'||v.id::text AS key, 'village' AS kind, v.name_bn AS title, v.slug AS param, NULL::text AS href, 1 AS rank, v.id FROM public.villages v, needle n WHERE n.q<>'' AND (strpos(lower(normalize(v.name_bn,NFC)),n.q)>0 OR strpos(lower(normalize(coalesce(v.name_en,''),NFC)),n.q)>0)
  UNION ALL SELECT 'p'||p.id::text,'project',p.title,p.id::text,NULL,2,p.id FROM public.projects p,needle n WHERE p.is_published AND n.q<>'' AND (strpos(lower(normalize(p.title,NFC)),n.q)>0 OR strpos(lower(normalize(coalesce(p.description,''),NFC)),n.q)>0)
  UNION ALL SELECT 'r'||r.id::text,'representative',coalesce(r.name_bn,r.position),r.id::text,NULL,3,r.id FROM public.representatives r,needle n WHERE r.is_published AND n.q<>'' AND (strpos(lower(normalize(coalesce(r.name_bn,''),NFC)),n.q)>0 OR strpos(lower(normalize(coalesce(r.name_en,''),NFC)),n.q)>0 OR strpos(lower(normalize(r.position,NFC)),n.q)>0)
  UNION ALL SELECT 'g'||p.id::text,'page',p.title_bn,p.slug,NULL,4,p.id FROM public.pages p,needle n WHERE p.status='published' AND n.q<>'' AND strpos(lower(normalize(p.title_bn,NFC)),n.q)>0
  UNION ALL SELECT 'n'||x.id::text,'news',x.title,NULL,NULL,5,x.id FROM public.news x,needle n WHERE x.is_published AND n.q<>'' AND strpos(lower(normalize(x.title,NFC)),n.q)>0
  UNION ALL SELECT 'o'||x.id::text,'notice',x.title,NULL,NULL,6,x.id FROM public.notices x,needle n WHERE x.is_published AND n.q<>'' AND strpos(lower(normalize(x.title,NFC)),n.q)>0
  UNION ALL SELECT 'd'||x.id::text,'document',x.title,NULL,x.file_url,7,x.id FROM public.documents x,needle n WHERE x.is_published AND n.q<>'' AND strpos(lower(normalize(x.title,NFC)),n.q)>0
 ), counts AS (SELECT count(*) AS total, greatest(1,ceil(count(*)/10.0)::integer) AS pages FROM hits),
 bounds AS (SELECT total,pages,least(greatest(1,coalesce(_page,1)),pages) AS current FROM counts),
 limited AS (SELECT key,kind,title,param,href FROM hits ORDER BY rank,id LIMIT 10 OFFSET (SELECT (current-1)*10 FROM bounds))
 SELECT jsonb_build_object('total',total,'pages',pages,'current',current,'items',coalesce((SELECT jsonb_agg(l) FROM limited l),'[]'::jsonb)) FROM bounds;
$$;
REVOKE ALL ON FUNCTION public.search_published_content(text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_published_content(text,integer) TO anon, authenticated, service_role;