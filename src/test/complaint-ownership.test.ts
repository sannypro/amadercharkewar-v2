import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const migration = readFileSync('drizzle/migrations/0023_citizen_own_complaints_and_verified_guest_link.sql', 'utf8');
describe('complaint ownership safeguards', () => {
  it('grants authenticated owners SELECT without publication restrictions', () => {
    const policy = migration.split(';')[0];
    expect(policy).toContain('FOR SELECT TO authenticated USING (citizen_id = auth.uid())');
    expect(policy).not.toContain('is_published');
  });
  it('links only unowned complaints matched against private email', () => {
    expect(migration).toContain('FROM public.complaint_private p');
    expect(migration).toContain('c.citizen_id IS NULL');
    expect(migration).toContain('lower(trim(p.email))=lower(trim(NEW.email))');
    expect(migration).toContain('SET citizen_id=NEW.id');
  });
  it('waits for verified email and runs on email confirmation', () => {
    expect(migration).toContain('NEW.email_confirmed_at IS NOT NULL');
    expect(migration).toContain('AFTER UPDATE OF email_confirmed_at ON auth.users');
  });
});