
-- pgcrypto lives in the extensions schema; the new functions' search_path must include it
ALTER FUNCTION public.submit_complaint(text, text, text, uuid, text, boolean, boolean, text, text, text, text) SET search_path = public, extensions;
ALTER FUNCTION public.track_complaint(text, text) SET search_path = public, extensions;
ALTER FUNCTION public.link_complaint(text, text) SET search_path = public, extensions;
ALTER FUNCTION public.post_complaint_message(text, text, text) SET search_path = public, extensions;
ALTER FUNCTION public.submit_feedback(text, text, integer, boolean, integer, text) SET search_path = public, extensions;
