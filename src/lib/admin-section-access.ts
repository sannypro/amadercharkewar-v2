export const sectionPermissions: Record<string, string> = {
  homepage: 'manage_homepage', footer: 'manage_settings', terms: 'manage_representatives',
  progress: 'manage_projects', categories: 'manage_projects', years: 'manage_finance',
  pages: 'manage_pages', menus: 'manage_menus', news: 'manage_notices', media: 'manage_media',
  wards: 'manage_wards', villages: 'manage_villages', reps: 'manage_representatives',
  versions: 'manage_pages', audit: 'view_audit', settings: 'manage_settings', seo: 'manage_settings',
  projects: 'manage_projects', finance: 'manage_finance', services: 'manage_pages', documents: 'manage_documents',
  complaints: 'view_complaints', questions: 'review_complaints',
};
// These operations remain owner-only at their RPC/trigger security boundaries.
const ownerSections = new Set(['all-content', 'contact-content', 'team', 'permissions', 'controls', 'visibility', 'announcements', 'overview', 'feedback']);
export function canAccessAdminSection(id: string, isSuper: boolean, permissions: readonly string[]): boolean {
  if (isSuper) return true;
  if (id === 'home') return true;
  if (ownerSections.has(id)) return false;
  const permission = sectionPermissions[id];
  return !!permission && permissions.includes(permission);
}