REVOKE ALL ON public.contact_messages,public.verification_reviews FROM anon;
REVOKE ALL ON FUNCTION public.verify_complaint_pin(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.verify_complaint_pin(uuid,text) TO service_role;
REVOKE ALL ON FUNCTION public.submit_contact(text,text,text,text,text,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_contact(text,text,text,text,text,uuid,text) TO service_role;
