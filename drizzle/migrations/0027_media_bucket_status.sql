CREATE FUNCTION public.media_bucket_is_public() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT COALESCE((SELECT b.public FROM storage.buckets b WHERE b.id = 'media'), false); $$;
REVOKE ALL ON FUNCTION public.media_bucket_is_public() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.media_bucket_is_public() TO authenticated;