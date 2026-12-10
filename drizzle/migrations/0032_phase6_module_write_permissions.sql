ALTER POLICY "staff write" ON public.notices TO authenticated
USING (public.has_permission(auth.uid(), 'manage_notices'))
WITH CHECK (public.has_permission(auth.uid(), 'manage_notices'));

ALTER POLICY "project_editor_draft" ON public.projects TO authenticated
USING (public.has_permission(auth.uid(), 'manage_projects'))
WITH CHECK (public.has_permission(auth.uid(), 'manage_projects') AND (public.has_role(auth.uid(), 'super_admin') OR (NOT is_published AND workflow_state <> 'published')));

ALTER POLICY "staff write" ON public.documents TO authenticated
USING (public.has_permission(auth.uid(), 'manage_documents'))
WITH CHECK (public.has_permission(auth.uid(), 'manage_documents'));

ALTER POLICY "finance_editor_draft" ON public.financial_records TO authenticated
USING (public.has_permission(auth.uid(), 'manage_finance'))
WITH CHECK (public.has_permission(auth.uid(), 'manage_finance') AND (public.has_role(auth.uid(), 'super_admin') OR (NOT is_published AND workflow_state <> 'published')));

ALTER POLICY "pages staff write" ON public.pages TO authenticated
USING (public.has_permission(auth.uid(), 'manage_pages'))
WITH CHECK (public.has_permission(auth.uid(), 'manage_pages'));

ALTER POLICY "sections staff write" ON public.homepage_sections TO authenticated
USING (public.has_permission(auth.uid(), 'manage_homepage'))
WITH CHECK (public.has_permission(auth.uid(), 'manage_homepage'));

ALTER POLICY "menu staff write" ON public.menu_items TO authenticated
USING (public.has_permission(auth.uid(), 'manage_menus'))
WITH CHECK (public.has_permission(auth.uid(), 'manage_menus'));

ALTER POLICY "staff read private" ON public.complaint_private TO authenticated
USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'moderator') OR public.has_role(auth.uid(), 'complaint_reviewer'));