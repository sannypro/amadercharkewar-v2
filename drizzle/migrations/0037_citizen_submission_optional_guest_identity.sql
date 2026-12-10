DO $$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.submit_guarded_citizen_form(text,jsonb,text,uuid,text,integer)'::regprocedure) INTO definition;
 definition := replace(definition, '_user_id uuid, _honeypot text, _elapsed_ms integer)', '_user_id uuid DEFAULT NULL::uuid, _honeypot text DEFAULT ''''::text, _elapsed_ms integer DEFAULT 0)');
 EXECUTE definition;
END $$;