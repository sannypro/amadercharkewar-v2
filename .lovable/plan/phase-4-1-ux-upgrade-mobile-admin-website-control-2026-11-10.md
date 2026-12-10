# Phase 4.1 — UX Upgrade, Mobile Admin & Website Control

Additive enhancement only. No rebuild, no Phase 5, no data loss. All Phase 3.5/4 modules, tables, and workflows stay.

## 1. Current mobile problems found
- Admin uses one horizontal-scroll tab bar with 21 tabs — unusable on phones; no grouping, no current-section label.
- Notification panel is a fixed `w-80` dropdown that clips on small screens; body text truncates instead of wrapping.
- Several admin lists/forms use `flex flex-wrap` rows that collapse or clip at 320–430px.
- No dashboard landing page — overview is just 6 stat cards.

## 2. Notification center fixes
- Keep the existing `notifications` table, triggers, and 30s polling — no second system.
- Rebuild the panel: desktop dropdown, mobile full-width bottom sheet (shadcn Drawer/Sheet); independent scroll, wrapped text, visible close button, outside-tap close.
- Per-notification mark read/unread, mark all read, filter (all/unread/by type), Bengali empty state.
- Separate counts kept distinct: unread notifications, unread complaint messages, new complaints, new questions, pending reviewer recommendations, my assignments — shown as labeled badges, never merged into one misleading number.

## 3. Simpler admin structure
Replace the tab bar with a grouped navigation (desktop: collapsible sidebar; mobile: top bar + drawer that closes after navigation and never traps controls). Groups, reusing existing modules:
- **ড্যাশবোর্ড**: সারসংক্ষেপ (new landing: key stats, pending tasks, unread, recent audit activity, quick actions)
- **নাগরিক ব্যবস্থাপনা**: অভিযোগ, প্রশ্নোত্তর, মতামত
- **ওয়েবসাইট কনটেন্ট**: হোমপেজ, পেজ, মেনু, সংবাদ ও নোটিশ, মিডিয়া
- **ইউনিয়ন তথ্য**: ওয়ার্ড, গ্রাম, জনপ্রতিনিধি
- **টিম ও নিরাপত্তা**: টিম, অনুমতি, সংস্করণ ইতিহাস, অডিট লগ
- **সেটিংস**: সেটিংস, SEO, ওয়েবসাইট নিয়ন্ত্রণ (new), পেজ দৃশ্যমানতা (new), ঘোষণা ও পপআপ (new)
- প্রকল্প/আর্থিক/সেবা/নথি stay as "পরবর্তী ধাপে" placeholders, shown only to Super Admin.
- Non-super staff see only অভিযোগ/প্রশ্নোত্তর (role-filtered, as today). Module search box + Bengali labels + lucide icons. No capability removed.

## 4. Global feature control (new, Super Admin only)
- New table `feature_flags`: key, label_bn, description, state (`enabled`, `hidden`, `maintenance`, `disabled`), maintenance/unavailable messages, updated_by/at. Seeded with: complaint submission, tracking, registration, Q&A, representatives, projects, budget, villages, notices, news, documents, services, emergency, feedback, search.
- RLS: anon/authenticated SELECT; INSERT/UPDATE only via `set_feature_flag` security-definer RPC that verifies super_admin. Audit trigger on every change. Auth, admin, and tracking-restore flags are hard-blocked from being disabled.
- Enforcement: public routes check the flag and show a configurable unavailable/maintenance page; nav items hide when `hidden`; `submit_complaint`/`submit_question`/registration check the flag server-side and refuse when disabled. Disabling never deletes data; dependency warnings shown in the confirm dialog (e.g. disabling submission does not affect tracking or admin management).

## 5. Page visibility manager (new, Super Admin only)
- New table `page_visibility`: route key, title, visible, nav_visible, noindex, unavailable_message, publish_at/hide_at (optional schedule), updated_by/at. Covers built-in public pages (representatives, projects, budget, notices, documents, questions, services, villages, emergency, track, complaints) plus CMS `pages` rows (which keep using their existing status field).
- Hidden page: removed from nav/homepage listings, direct URL shows the configured unavailable page with noindex, content preserved; re-showing restores everything. Auth/admin/private routes are not listed and cannot be hidden.
- Writes via super-admin-verified RPC + audit trigger.

## 6. Popup & announcement manager (new, Super Admin only)
- New table `announcements`: title_bn, title_en, body, type (info/notice/warning/emergency/maintenance), image_url, cta label+link, status (draft/published/archived), start_at/end_at, frequency (once-per-visitor / once-per-session / every-visit / interval hours), priority, updated_by/at.
- Admin UI: editor with preview, publish/schedule/expire/archive/restore. Public renderer in SiteLayout: at most one popup at a time (highest priority, within schedule), dismissible (localStorage/sessionStorage per frequency), emergency styled prominently but still dismissible.
- RLS: published+in-schedule rows readable by anon; writes super-admin-only via RPC; audit trigger.

## 7. Global loading/empty/error states
- Shared components: `Loading` (skeleton cards/rows), `ErrorState` (Bengali message + retry), existing `EmptyState` reused everywhere; central Bengali message constants (লোড হচ্ছে…, কোনো রেকর্ড নেই, লোড ব্যর্থ, সংযোগ সমস্যা, অনুমতি নেই, সংরক্ষিত, প্রকাশিত, মুছে ফেলা হয়েছে, আপলোড ব্যর্থ, আবার চেষ্টা করুন).
- Buttons: inline spinner + disabled while submitting (no double submit); uploads: per-file progress/status with retry; every query gets error→retry, never an endless spinner.

## 8. Q&A permanent delete
- Archive remains the default (existing status flow). New `delete_question_permanent` security-definer RPC: super-admin only, requires reason (min 10 chars) + the question text re-typed for confirmation, deletes the question and its answers, writes a minimal non-identifying audit row. UI: danger zone in question detail with explicit confirm dialog.

## 9. Quick settings / personalization (kept light)
- Super Admin can pick dashboard landing section and toggle which summary cards show; stored in `site_settings` under a per-user key, loaded dynamically. No elaborate customization beyond that.

## 10. Database changes (all additive)
- Tables: `feature_flags`, `page_visibility`, `announcements` — each with GRANTs (anon SELECT where public, service_role ALL), RLS, audit triggers.
- RPCs: `set_feature_flag`, `set_page_visibility`, `save_announcement` (all verify super_admin), `delete_question_permanent`. Guard checks added inside `submit_complaint` / `submit_question`.
- No existing table/column dropped or retyped; no existing row modified.

## 11. Security & permissions
- All new controls enforced server-side (RPC role checks + RLS), never frontend-only. Audit log records actor, action, record, timestamp, before/after (no secrets), reason where required. Audit logs remain read-only for non-super roles. No new public write paths.

## 12. Testing plan
- Playwright at 320, 375, 430, tablet, desktop: admin dashboard, drawer, notification sheet, Q&A inbox/detail, popup editor, page visibility, website controls, complaint admin — checking overflow, clipping, overlapping nav, Bengali text.
- Role tests: super admin toggles a feature and hides a page (verified publicly, then restored); reviewer/resident/guest blocked from controls; Q&A permanent delete on a safe test record only.
- Data preservation before/after: 9 wards, 20 villages, complaints, accounts, Q&A, notifications, evidence files, CMS records, super admin, role permissions.

## 13. Migration & preservation
- All changes additive; flags/pages default to current behavior (everything enabled/visible), so nothing changes publicly until the Super Admin acts. Complexity: medium-large — 3 new tables, 4 RPCs, admin shell rebuild, 3 new admin modules, public gating/renderer, state components, full test pass.
