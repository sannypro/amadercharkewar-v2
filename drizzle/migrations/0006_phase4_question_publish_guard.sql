
-- Only super_admin may publish/unpublish questions or answers, or mark a question published
CREATE OR REPLACE FUNCTION public.guard_question_publish()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'super_admin') THEN
    IF NEW.is_published IS DISTINCT FROM OLD.is_published THEN
      RAISE EXCEPTION 'only super admin can publish questions or answers';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER questions_publish_guard BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.guard_question_publish();
CREATE TRIGGER answers_publish_guard BEFORE UPDATE ON public.answers
  FOR EACH ROW EXECUTE FUNCTION public.guard_question_publish();
CREATE TRIGGER answers_insert_guard BEFORE INSERT ON public.answers
  FOR EACH ROW EXECUTE FUNCTION public.guard_question_publish();

-- Audit the new Phase 4 tables
CREATE TRIGGER audit_messages AFTER INSERT OR UPDATE OR DELETE ON public.complaint_messages FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_notes AFTER INSERT OR UPDATE OR DELETE ON public.complaint_notes FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
CREATE TRIGGER audit_reviews AFTER INSERT OR UPDATE OR DELETE ON public.complaint_reviews FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
