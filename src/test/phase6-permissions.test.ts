import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { canAccessAdminSection } from '../lib/admin-section-access';

const sql = readFileSync('drizzle/migrations/0032_phase6_module_write_permissions.sql', 'utf8');
const changes = sql.split(';').map((statement) => statement.trim());

describe('Phase 6 module permission boundaries', () => {
  for (const [table, section, permission] of [
    ['notices', 'news', 'manage_notices'],
    ['projects', 'projects', 'manage_projects'],
    ['documents', 'documents', 'manage_documents'],
    ['financial_records', 'finance', 'manage_finance'],
    ['pages', 'pages', 'manage_pages'],
    ['homepage_sections', 'homepage', 'manage_homepage'],
    ['menu_items', 'menus', 'manage_menus'],
  ]) {
    it(`${table} requires ${permission} on existing and saved rows`, () => {
      const policy = changes.find((statement) => statement.includes(`ON public.${table} TO`));
      expect(policy).toContain(`USING (public.has_permission(auth.uid(), '${permission}'))`);
      expect(policy).toContain(`WITH CHECK (public.has_permission(auth.uid(), '${permission}')`);
      expect(canAccessAdminSection(section ?? '', false, [permission ?? ''])).toBe(true);
      expect(canAccessAdminSection(section ?? '', false, ['view', 'review_records'])).toBe(false);
      expect(canAccessAdminSection(section ?? '', true, [])).toBe(true);
    });
  }
  it('permits reviewer reads only for authenticated complaint review roles', () => {
    const policy = changes.find((statement) => statement.includes('ON public.complaint_private'));
    expect(policy).toContain('TO authenticated');
    expect(policy).toContain("USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'moderator') OR public.has_role(auth.uid(), 'complaint_reviewer'))");
    expect(policy).not.toContain('WITH CHECK');
  });
  for (const table of ['projects', 'financial_records']) {
    it(`${table} keeps non-owner writes unpublished`, () => {
      const policy = changes.find((statement) => statement.includes(`ON public.${table} TO`));
      expect(policy).toContain("public.has_role(auth.uid(), 'super_admin') OR (NOT is_published AND workflow_state <> 'published')");
    });
  }
  it('page grants do not open the reserved owner-only Contact editor', () => {
    expect(canAccessAdminSection('contact-content', false, ['manage_pages'])).toBe(false);
  });
});