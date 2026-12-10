CREATE OR REPLACE FUNCTION public.audit_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _row jsonb; _rid uuid;
BEGIN
  _row := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(old) ELSE to_jsonb(new) END;
  BEGIN
    _rid := (_row ->> 'id')::uuid;
  EXCEPTION WHEN OTHERS THEN
    _rid := NULL;
  END;
  INSERT INTO public.audit_logs(actor_id, action, table_name, record_id, details)
    VALUES (auth.uid(), TG_OP, TG_TABLE_NAME, _rid, _row);
  RETURN COALESCE(new, old);
END $$;