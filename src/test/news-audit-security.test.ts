import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { auditChanges } from '../lib/audit-display';

const sql = readFileSync('drizzle/migrations/0029_secure_upload_ownership_and_audit_diffs.sql', 'utf8');
describe('upload and permission restrictions', () => {
  it('binds media uploads to the authenticated owner', () => {
    expect(sql.match(/ALTER POLICY "media staff upload"[^;]+/)?.[0]).toContain('owner = auth.uid()');
  });
  it('binds private evidence uploads to the authenticated owner', () => {
    expect(sql.match(/ALTER POLICY "evidence own upload"[^;]+/)?.[0]).toContain('owner = auth.uid()');
  });
  it('allows only staff to read role permissions', () => {
    expect(sql.match(/ALTER POLICY "perms readable"[^;]+/)?.[0]).toContain('USING (public.is_staff(auth.uid()))');
  });
  it('retains concrete before and after values without mixing actor metadata', () => {
    expect(auditChanges({ actor: { email: 'test@example.test' }, diff: { is_published: { before: false, after: true } } })).toEqual([{ key: 'is_published', before: false, after: true }]);
  });
});