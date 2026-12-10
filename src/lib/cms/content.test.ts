import { describe, it, expect } from 'vitest';
import { insertMissingContent, resolveContent, missingContentKeys } from './content';
describe('CMS migration safeguards', () => {
  it('never replaces administrator edits when initial values are applied again', () => {
    expect(insertMissingContent({ contact: 'Owner edit' }, { contact: 'Old default', heading: 'Existing heading' })).toEqual({ contact: 'Owner edit', heading: 'Existing heading' });
  });
  it('keeps meaningful leading and trailing spaces unchanged', () => {
    expect(resolveContent({ introduction: ' এবং প্রশ্ন করতে ' }, 'introduction', 'old')).toBe(' এবং প্রশ্ন করতে ');
  });
  it('reports missing saved keys rather than treating fallback rendering as a migration', () => {
    expect(missingContentKeys({})).toContain('routes.index.018');
  });
});