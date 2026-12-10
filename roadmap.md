# Phase 4.1 Roadmap

## News automation CMS follow-up
- [x] Complete free-Gemini-only drafting, accurate collection results, bounded retry/recovery and human-edit protection
- [x] Verify RSS duplicate handling, owner approval, CMS/public cache refresh and existing daily schedule
- [x] Run regression and real owner/public flows; preserve existing content and report external blockers
- [ ] Owner confirms Gemini free-tier/terms checkboxes to enable AI drafting — owner decision

## Approved remediation — Stage 3 only
- [x] Measure homepage/search/admin request counts and database query plans/connection health
- [x] Reduce public search overfetch and page-unrelated civic reads with published-only, bounded queries
- [x] Share user-scoped notification reads/counts; avoid overlapping/background polling
- [x] Trim dashboard audit retrieval and add only measured, justified additive indexes
- [x] Validate privacy/cache invalidation, real signed-in/public flows, tests/build and before/after report; stop before Stage 4

## Approved remediation — Stage 2 only
- [x] Measure response path, cold/warm desktop/mobile rendering and layout shifts
- [x] Hydrate server query data, coordinate homepage and preserve public content freshness
- [x] Fix Contact hydration, stable public lists and budget loading
- [x] Bounded public read errors/retry and complaint double-submit protection
- [x] Run regression tests, recovery/download flows and before/after report; stop before Stage 3

## Approved remediation — Stage 1 only
- [x] Harden private evidence authorization and exact complaint/file binding without policy changes
- [x] Neutralize Finance CSV text formulas while preserving numeric amounts and Bengali content
- [x] Run focused authorization/CSV regressions — 87 tests passed; latest harness build OK
- [x] Budget CSV browser download — desktop/mobile succeeded; current published ledger is empty, so downloaded header-only CSV
- [ ] Full synthetic multi-role/upload/URL-expiry checks — blocked until isolated staging backend is confirmed
- [x] Report Stage 1 implementation/tests/remaining validation limits; stop before Stage 2

## Phase 6 approved security and stability audit
- [x] Align seven civic/CMS write policies with their module permissions, preserving public reads and owner-only safeguards
- [x] Confirm complaint reviewer private-record read access without expanding public access
- [x] Ensure mobile menu outside/backdrop/navigation dismissal without redesign
- [x] Run permission and navigation regressions, live checks and build validation

## News automation and complete news CMS
- [x] Free Gemini drafting (owner switch, quota-safe fallback), daily 7 AM BD collection schedule
- [x] Free Gemini server-side config (used when key present, else built-in AI)
- [ ] Gemini key from owner; publisher permission for আমার বিক্রমপুর before activating
- [x] Inspect existing news UI/schema, permissions, version history, media and scheduling support
- [x] Verify public Gemini pricing/terms and local RSS availability; account-specific free quota remains unverified
- [x] Approve implementation plan before application/database changes
- [ ] Extend existing news editing, publication safeguards, version preview/restore and public detail/transparency
- [x] Register 16 requested sources with pending/error notes and integrated source management; local registry rendering verified
- [ ] Implement bounded/deduplicated collection, private processing state and free-Gemini-only recovery
- [ ] Configure eligible free Gemini key and verify account tier/terms before enabling inference
- [ ] Verify daily scheduling or secure manual fallback, lifecycle/security tests and completion report
- [x] Verify draft creation, owner publication, published edit remaining published, unpublish and confirmed deletion; 9 feed/rule tests pass
- [ ] Complete automated collection runtime verification, Gemini integration and quota recovery, schedule callback, public readback/restore/role-matrix tests; Gemini eligibility and source permission confirmation are external blockers

## Current audit fixes
- [x] Enable public media bucket; complaint evidence remains private
- [x] Media thumbnails, copy links, shared picker and uploads in homepage/news/notices/projects/representatives
- [x] Village creation, civic deletion and document uploads
- [x] Staff role coverage and safe project/representative relationships
- [x] Outside-tap mobile menu dismissal and regression verification

## Requested dashboard fixes
- [x] Allow citizens to read their own unpublished complaints
- [x] Link unowned guest complaints after verified signup email, using private contact email
- [x] Show and open staff menus according to granted permissions; preserve owner-only controls
- [x] Run ownership/menu regression checks (9 passed), verify live policy/trigger and owner menu navigation
- [ ] Resident signup/linking and staff-session click-through — needs approved access to those accounts or a disposable verified test account

- [x] Control tables: feature_flags, page_visibility, announcements + RLS/grants/audit
- [x] RPCs: set_feature_flag, set_page_visibility, save_announcement, delete_question_permanent + feature guards in submit_complaint/submit_question
- [x] Flexible audit trigger (text-PK tables)
- [x] Mobile-first admin shell: grouped sidebar, mobile drawer, module search, role filtering, dashboard home
- [x] Notification center: mobile bottom sheet, desktop dropdown, filters, per-item read/unread, distinct counts
- [x] Website Controls module (feature on/off/hidden/maintenance, confirm dialogs, dependency warnings)
- [x] Page Visibility Manager (hide/show, nav visibility, noindex, schedule, custom message)
- [x] Popup/Announcement manager + public renderer (frequency, priority, schedule, dismiss; not shown on /admin)
- [x] Global states: Loading skeletons, ErrorState+retry, Bengali message constants
- [x] Q&A permanent delete (super admin, reason + retype confirmation, audit event)
- [x] Public route gating via FeatureGate on all public pages + registration gate
- [x] Playwright: feature off→public blocked→nav hidden→restored; page hide/show; announcement publish/dismiss/archive; Q&A delete; mobile 320/375/430 no overflow
- [x] Data preservation verified (9 wards, 20 villages, 2 complaints, 1 super admin)
- [ ] Role-matrix click-through with separate staff accounts (reviewer/moderator) — needs extra test accounts

# Phase 5 Roadmap

## News images and audit security follow-up
- [x] Render saved featured images on public lists and admin thumbnails/previews
- [x] Attribute audit activity and record before/after field changes
- [x] Bind storage uploads to authenticated owners and restrict permission reads to staff
- [x] Verify published news images on desktop/mobile, upload/save/readback, actor/diff logging, owner audit screen and security re-scan; requested findings no longer appear

## Mandatory completion correction — full existing-content CMS migration
- [ ] Inventory every public route and shared public content; map exact text/media/link values to stable keys
- [x] Capture a targeted CMS migration snapshot and preserve administrator-edited records
- [x] Save the reviewed inventory idempotently; verify independent copy values and preserve source-owned settings/Contact
- [x] Add Super Admin “সব ওয়েবসাইট কনটেন্ট” inventory with prefilled editing, drafts, preview, publishing and version restoration
- [ ] Bind all intended editable public content to saved CMS values without changing layouts, especially Contact
- [x] Publish an honest page-by-page report in cms-migration-report.md; representative editor/public lifecycle verified
- [ ] Certify every conditional/detail field individually — requires populated-state validation; not certified complete

## Current priority — Contact Page restoration
- [x] Restore the actual pre-Phase-5 Contact Page without redesigning it
- [x] Add Super Admin-only text editor with draft, preview, publish and audit/version history
- [x] Verify text-only publication and original desktop/mobile layout; change no other public page, header or footer
- Original Contact area is pixel-identical to the saved desktop reference; no original contact form existed, so none was added. Draft/publication/restoration verified as Super Admin; 320/375/430/768px layouts checked without overflow.
- Phase 5 expansion paused by the owner's Contact-only instruction; retain existing unrelated changes untouched.

- [x] Read Phase 5 brief; audit public routes, CMS/admin code, live schema/policies/storage and mobile rendering
- [x] Review and approve Phase 5 plan
- [ ] Stage 1: security prerequisites, CMS completion, footer/contact management and private contact inbox
- [ ] Stage 2: citizen homepage/navigation/dashboard/search, accessible loading/error states
- [ ] Stage 3: representatives, historical terms, verification/publication
- [ ] Stage 4: projects, progress history, galleries and evidence
- [ ] Stage 5: financial years, documented income/expenditure/allocation/release, reports
- [ ] Stage 6: ward dashboards, verified-coordinate maps and comparable charts
- [ ] Stage 7: role/API/storage/regression tests, mobile checks, data comparison and final report

## Phase 5 implementation status
- [x] Central fail-closed PIN verification; notification helper restriction; singleton admin index
- [x] Additive contact/terms/progress/financial-year/review/category/redirect models
- [x] Contact form → private owner inbox end-to-end verified
- [x] Core representative/project/finance/document/term/progress/year admin screens and public detail/ward/search views
- [x] Financial calculation tests, draft/live page save, expanded safe block rendering, source validation
- [x] Footer column/link editor and public rendering; expanded block inputs and built-in page binding
- [x] Column, statistics, highlight and safe formatted-text blocks with item editors
- [x] Own-account conversations/read-receipt support and public search over civic/news/notice/document records
- [x] Search pagination (10/page, URL-based) and accessible result states
- [x] Shared page loading screen; loading/error states on questions, complaints, villages, admin complaints
- [x] Per-file staff evidence reviews (staff-only history) and 'assigned to me' filter
- [ ] Multi-role click-through with separate reviewer/moderator accounts — needs test accounts
- [x] Disposable project create/publish/public-detail readback verified; disposable contact/project data removed
- [x] Ward dashboards, verified-location links and finance comparison chart
- [ ] Populated representative/finance/multi-term end-to-end tests
- [ ] Outgoing contact email — requires sender-domain configuration

## Approved remediation — Stage 5 only
- [x] Environment check, stop conditions, read-only 1/3/5-user baseline on public pages (0 errors) and DB health before/after
- [ ] Concurrent write/auth/upload/spike/soak/recovery/integrity tests — blocked: no isolated staging database

## Approved remediation — Stage 6 only
- [x] Read-only monitoring/backup/recovery verification and report
- [ ] Backup timestamp check — needs owner to view Backups page
- [ ] Isolated restore drill — needs owner approval and a separate project

## Bot and spam defenses
- [x] Complaint/question honeypot and under-2-second checks
- [x] Per-user/connection hourly limits: 5 complaints, 10 questions
- [x] Assistant 3-second send cooldown
- [x] Tests and live submission check; hourly rejection screen not browser-checked
