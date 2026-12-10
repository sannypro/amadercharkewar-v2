
-- New complaint lifecycle statuses (used from the next migration onward)
ALTER TYPE public.complaint_status ADD VALUE IF NOT EXISTS 'received';
ALTER TYPE public.complaint_status ADD VALUE IF NOT EXISTS 'info_requested';
ALTER TYPE public.complaint_status ADD VALUE IF NOT EXISTS 'archived';

-- ============ EXTEND EXISTING TABLES (additive) ============
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS citizen_id uuid;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS assigned_to uuid;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal';
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS delete_reason text;
CREATE INDEX IF NOT EXISTS complaints_citizen_idx ON public.complaints (citizen_id) WHERE citizen_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS complaints_assigned_idx ON public.complaints (assigned_to) WHERE assigned_to IS NOT NULL;

ALTER TABLE public.complaint_private ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.complaint_private ADD COLUMN IF NOT EXISTS failed_pin_attempts int NOT NULL DEFAULT 0;
ALTER TABLE public.complaint_private ADD COLUMN IF NOT EXISTS pin_locked_until timestamptz;

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new';
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS reviewed_by uuid;

-- ============ COMPLAINT MESSAGES (citizen-visible chat) ============
CREATE TABLE public.complaint_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  sender_id uuid,
  sender_type text NOT NULL CHECK (sender_type IN ('citizen','moderator','reviewer','super_admin')),
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX complaint_messages_complaint_idx ON public.complaint_messages (complaint_id, created_at);
GRANT SELECT ON public.complaint_messages TO authenticated;
GRANT ALL ON public.complaint_messages TO service_role;
ALTER TABLE public.complaint_messages ENABLE ROW LEVEL SECURITY;
-- Reads: staff, the owning citizen account. Writes only via security-definer functions.
CREATE POLICY "messages readable by staff and owner" ON public.complaint_messages FOR SELECT TO authenticated
  USING (is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.complaints c WHERE c.id = complaint_id AND c.citizen_id = auth.uid()));

-- ============ INTERNAL NOTES (staff only) ============
CREATE TABLE public.complaint_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  author_id uuid,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.complaint_notes TO authenticated;
GRANT ALL ON public.complaint_notes TO service_role;
ALTER TABLE public.complaint_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notes staff read" ON public.complaint_notes FOR SELECT TO authenticated USING (is_staff(auth.uid()));
CREATE POLICY "notes staff write" ON public.complaint_notes FOR INSERT TO authenticated
  WITH CHECK (is_staff(auth.uid()) AND author_id = auth.uid());

-- ============ REVIEWER RECOMMENDATIONS (never final) ============
CREATE TABLE public.complaint_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL,
  recommendation text NOT NULL CHECK (recommendation IN ('approve','reject','request_info')),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.complaint_reviews TO authenticated;
GRANT ALL ON public.complaint_reviews TO service_role;
ALTER TABLE public.complaint_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviews staff read" ON public.complaint_reviews FOR SELECT TO authenticated USING (is_staff(auth.uid()));
CREATE POLICY "reviews reviewer insert" ON public.complaint_reviews FOR INSERT TO authenticated
  WITH CHECK (reviewer_id = auth.uid() AND (has_role(auth.uid(),'super_admin') OR has_role(auth.uid(),'complaint_reviewer') OR has_role(auth.uid(),'moderator')));

-- ============ SATISFACTION FEEDBACK ============
CREATE TABLE public.complaint_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL UNIQUE REFERENCES public.complaints(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  resolution_satisfied boolean,
  communication_rating int CHECK (communication_rating BETWEEN 1 AND 5),
  feedback text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.complaint_feedback TO authenticated;
GRANT ALL ON public.complaint_feedback TO service_role;
ALTER TABLE public.complaint_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feedback staff and owner read" ON public.complaint_feedback FOR SELECT TO authenticated
  USING (is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.complaints c WHERE c.id = complaint_id AND c.citizen_id = auth.uid()));

-- ============ NOTIFICATIONS ============
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_unread_idx ON public.notifications (user_id, created_at DESC) WHERE read_at IS NULL;
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications own read" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notifications own update" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
