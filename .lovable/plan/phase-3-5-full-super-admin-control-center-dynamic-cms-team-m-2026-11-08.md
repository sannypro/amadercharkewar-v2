# Phase 3.5 — Full Super Admin Control Center, Dynamic CMS & Team Management

## Goal
Turn the admin dashboard into a database-driven control center: dynamic homepage, pages, menus, representatives, news/notices, media library, team invitations, granular permissions, version history, and extended audit logs — while preserving all existing data, the verified Super Admin account, and current security policies.

## Database changes (one additive migration, no data loss)

New tables (all with GRANTs + RLS):
- `pages` — slug, title_bn, title_en, content blocks (jsonb), status (draft/published/archived), SEO fields, created_by/updated_by
- `homepage_sections` — key, heading, body, image, CTA label/link, sort order, enabled, status
- `menu_items` — label, url, parent_id, sort order, enabled, location (desktop/mobile)
- `media` — file path, bucket, title, alt text, category, size, type, uploaded_by
- `admin_invites` — email, role, status (pending/accepted/revoked), invited_by, token timestamp
- `role_permissions` — role + permission key mapping (view/create/edit/delete/publish/manage_* etc.)
- `content_versions` — table_name, record_id, snapshot (jsonb), actor, created_at

Extended existing tables (additive columns only):
- `representatives`: add `term_start`, `term_end`, `status` (current/former/archived) — history preserved, never auto-replaced
- `news`, `notices`: add `is_featured`, `featured_image`, `archived_at`
- `app_role` enum: add `content_editor`, `complaint_reviewer` (existing roles untouched)

New security-definer functions:
- `has_permission(_user_id, _permission)` — checks role_permissions; super_admin always true
- `invite_team_member(_email, _role)` — super_admin only, records invitation
- `save_content_version()` trigger — snapshots rows on update for pages/sections/news/notices
- Guards: reviewer roles can never publish complaints; only super_admin sets `is_published` on complaints (enforced via trigger)

Storage: new public `media` bucket with RLS (public read, staff write).

## Frontend / dashboard

Rebuild `admin.tsx` into a sectioned control center (keeping every existing working section):
1. **Overview** — existing stats + pending invites
2. **Homepage** — edit hero title/subtitle/text/image, manage sections (add/edit/enable/disable/reorder), publish/unpublish
3. **Pages** — block-based editor (heading/paragraph/image/button blocks, no raw HTML), draft/publish/archive, slug + SEO fields; public route `/p/$slug` renders published pages
4. **Menus** — add/edit/reorder/enable items, parent-child dropdowns; SiteLayout loads menu from DB with current hardcoded nav as fallback
5. **Representatives** — full CRUD: chairman, ward members, women members, photos, terms, current/former/archived status, source + verification
6. **Wards / Villages** — existing editors + add new, search/filter, duplicate prevention
7. **News & Notices** — create/edit/draft/publish/unpublish/archive, featured flag, images
8. **Media Library** — upload images/PDFs (type + size validation), alt text, categories, reuse, safe delete
9. **Team Management** — invite by email (server function with admin client), assign roles, activate/deactivate, revoke; super_admin protections (no self-promotion, can't remove last super admin)
10. **Roles & Permissions** — permission matrix per role, enforced by `has_permission` in RLS
11. **Complaints** — existing manager kept; publish button restricted to super_admin
12. **Projects / Finance / Services / Documents / Q&A** — existing or clearly marked "পরবর্তী ধাপে" (planned), no fake functionality
13. **Settings** — extended: site name, tagline, logo, contact, social links, footer, disclaimer, beta notice, maintenance mode
14. **SEO** — per-page title/description/OG image stored in DB, safe defaults
15. **Version History** — view/restore snapshots per content item
16. **Audit Logs** — extended triggers covering invites, roles, content, settings, menus, representatives

Homepage (`index.tsx`) loads hero + sections from DB with current content as fallback defaults.

## Security rules honored
- No public signup; invites only via super_admin server function
- Permissions enforced in RLS + security-definer functions, not just UI
- `complaint_private` stays inaccessible publicly; complaints never auto-publish
- Existing 9 wards / 20 villages, complaints, audit logs untouched
- No fabricated representative data — fields start empty for the owner to fill

## Verification
- Typecheck + existing test suite
- Playwright: login as super admin, exercise each new section, confirm signed-out users see no unpublished content, confirm data counts unchanged (9 wards, 20 villages, complaints, audit rows)

## Explicitly not in this phase
Phase 4 complaint review workflow (only the permission structure is prepared), projects/finance/services full modules, resident self-registration.
