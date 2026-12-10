CREATE TABLE public.evidence_reviews(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
 file_name text NOT NULL CHECK (length(file_name) BETWEEN 1 AND 300),
 reviewer_id uuid NOT NULL,
 decision text NOT NULL CHECK (decision IN ('accepted','rejected','needs_more')),
 note text CHECK (note IS NULL OR length(note) <= 2000),
 created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.evidence_reviews TO authenticated;
GRANT ALL ON public.evidence_reviews TO service_role;
ALTER TABLE public.evidence_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY evidence_reviews_read ON public.evidence_reviews FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY evidence_reviews_insert ON public.evidence_reviews FOR INSERT TO authenticated WITH CHECK (reviewer_id = auth.uid() AND public.is_staff(auth.uid()));
CREATE INDEX evidence_reviews_complaint ON public.evidence_reviews(complaint_id, created_at DESC);