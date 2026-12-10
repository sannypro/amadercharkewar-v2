
-- Draft (unpublished) answers must remain insertable by staff; only publishing is super_admin-only
CREATE OR REPLACE FUNCTION public.guard_question_publish()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'super_admin') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.is_published THEN
        RAISE EXCEPTION 'only super admin can publish questions or answers';
      END IF;
    ELSIF NEW.is_published IS DISTINCT FROM OLD.is_published THEN
      RAISE EXCEPTION 'only super admin can publish questions or answers';
    END IF;
  END IF;
  RETURN NEW;
END $$;
