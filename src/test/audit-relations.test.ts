import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const sql = readFileSync('drizzle/migrations/0026_audit_staff_roles_and_civic_delete_relations.sql', 'utf8');
describe('audit access and relationship rules', () => {
  it('recognizes both additional staff roles', () => { const staff = sql.split(';')[0]; expect(staff).toContain("'content_editor','complaint_reviewer'"); expect(staff).toContain('user_id = _user_id'); });
  it('retains independent financial and citizen records', () => { for (const name of ['financial_records_project_id_fkey','questions_representative_id_fkey','answers_representative_id_fkey']) expect(sql).toMatch(new RegExp(`ADD CONSTRAINT ${name}[^;]+ON DELETE SET NULL`)); });
  it('cascades owned project and term history', () => { for (const name of ['project_progress_updates_project_id_fkey','representative_terms_representative_id_fkey']) expect(sql).toMatch(new RegExp(`ADD CONSTRAINT ${name}[^;]+ON DELETE CASCADE`)); });
  it('never includes private evidence in public media reads', () => { const policy = sql.slice(sql.indexOf('CREATE POLICY')); expect(policy).toContain("bucket_id = 'media'"); expect(policy).not.toContain('complaint-evidence'); const evidence = sql.slice(sql.indexOf('ALTER POLICY'), sql.indexOf('CREATE POLICY')); expect(evidence).toContain("'complaint_reviewer'"); expect(evidence).not.toContain("'content_editor'"); });
});