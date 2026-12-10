import { describe, expect, it } from 'vitest';
import { canAccessAdminSection } from './admin-section-access';
describe('admin section grants', () => {
  for (const [section, permission] of [['news','manage_notices'],['menus','manage_menus'],['pages','manage_pages'],['projects','manage_projects']]) {
    it(`${section} requires ${permission}`, () => {
      expect(canAccessAdminSection(section ?? '', false, [permission ?? ''])).toBe(true);
      expect(canAccessAdminSection(section ?? '', false, [])).toBe(false);
    });
  }
  it('super admin retains all sections', () => {
    expect(canAccessAdminSection('permissions', true, [])).toBe(true);
    expect(canAccessAdminSection('projects', true, [])).toBe(true);
  });
  it('content permission does not expose owner-only Contact or privileged team operations', () => {
    expect(canAccessAdminSection('contact-content', false, ['manage_pages'])).toBe(false);
    expect(canAccessAdminSection('team', false, ['manage_users'])).toBe(false);
  });
});