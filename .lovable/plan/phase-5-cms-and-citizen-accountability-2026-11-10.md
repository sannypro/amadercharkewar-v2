# Phase 5 — CMS and Citizen Accountability

## Approval boundary
Planning only; implementation awaits approval. Seven stages belong to Phase 5; later phases excluded.

## 1. Architecture and evidence
Reuse TanStack Start/React, existing Bengali design, Lovable Cloud auth/database/CMS/roles/audit/versions/admin/notifications. Preserve URLs/IDs.

Audited all routes/modules/migrations/functions and live schema/policies/storage. Browser checked 23 URLs, village detail and signed-in owner admin; nine pages at six widths had no overflow/runtime errors. Writes/email/uploads/staff rights remain untested. Existing test only checks routing.

Baseline: 9 wards/20 villages, 2 complaints/private rows/profiles, 1 Super Admin, 3 notifications, 160 audit entries; no questions/pages/reps/projects/finance. Private 10 MB buckets empty. Re-snapshot before changes; preserve both ফুলতলা records.

## 2. Page inventory and controls
D dynamic; P partial; S static. All source-inspected; no populated CMS page to test.

| URL | State and added Super Admin controls |
|---|---|
| `/` | P: dynamic hero/records; edit built-in text/actions/alt, all section ordering/visibility/preview |
| `/about` | S: CMS introduction/principles/sections |
| `/contact` | S placeholder: full contact editor/preview/form/private inbox |
| `/representatives` | P verified list: editable shell, filters/photos/person/terms workflow |
| `/projects` | P published cards: editable shell/categories, CRUD/details/progress/gallery |
| `/budget` | P rows/year: editable shell, scoped verified records/totals/sources/reports |
| `/services` | S eight entries: services/instructions/requirements/verified fees/links |
| `/questions` | P Q&A: editable guidance, respondent identity and states |
| `/news`, `/notices` | P lists: editable shell/empty text, media/pagination/details |
| `/documents` | P files: CRUD/categories/search/download/source/verification |
| `/emergency` | S six numbers: verified sourced directory; verify free/24-hour claim |
| `/villages` | P database/search: editable shell/guidance and ward links |
| `/villages/:slug` | P profiles: editable section titles, photos/docs/updates/ward links |
| `/complaints` | P public list: explanation/empty text/filter/pagination, privacy retained |
| `/complaints/new` | P form: safe editable guidance/labels, receipt copy/upload states |
| `/track` | P PIN/chat: guidance, isolated state/read receipts/private evidence |
| `/my` | P own records: citizen actions/profile/questions where owned, accurate unread |
| `/auth`, `/reset-password` | P auth: non-security copy/labels, citizen return path |
| `/privacy`, `/terms` | S policies: CMS revision/preview with mandatory privacy truths |
| `/p/:slug` | D four-block CMS: expanded blocks/draft-live/redirects/sharing metadata |
| `/admin` | Staff only: missing modules/effective permissions, not public content |

Missing: ward/former-leadership/details/search/inbox/reports/map views. Add routes with working content; preserve existing URLs.

### Shared inventory and security prerequisites
Static inventory: logo/menu labels/order/children; footer columns/links; homepage headings/actions; Contact details; informational/service/emergency/legal text. Shared name/tagline/Beta/disclaimer dynamic. Contact/SEO/social/logo settings partly disconnected. Four-block editor; project/finance/service/document admin placeholders.

Live functions contain nullable PIN checks; messaging/feedback lack consistent five-failure/15-minute lockout. Add one fail-closed verifier with serialized counters. Test disposable records, not citizens' private content.

Roles/UI/policies disagree; permission matrix does not consistently govern access. Editors can publish sensitive project/finance rows. Anonymous callers can execute notification helpers without authorization. Media metadata is public despite private files; representative audit triggers duplicated. Admin singleton claim lacks concurrency protection. Narrowly correct these without widening private access or changing owner.

Also harden team RPC errors, uploads/deletion pagination, draft/live edits and restore. Fix masked query errors, truncated finance totals, controls/noindex, account caches/read state and tracking state isolation. Findings are inspected, not exploit-tested.

## 4. CMS and Contact — Stage 1
Reuse pages/homepage sections/menus/settings/media/version tables; bind existing informational URLs to CMS, not duplicate pages. Transactional copy editable without changing security rules.

Add all requested block types with IDs/order/visibility. Server-validate schemas/URLs/embeds; no scripts/unsafe HTML; token-based appearance.

Draft/live revisions and preview; no silent live overwrite. Slug redirects; restore as new checked draft revision.

Footer: logo/name/tagline/intro/contact/social/ordered columns/links/visibility/copyright/year/appearance/announcement and phone/desktop preview. Canonical expanded disclaimer and Beta remain visible; confirmation protects edits, not forbidden disclosure removal.

Contact: optional real details/hours/social/map/emergency sources, editable page/preview. Private Bengali form with validation/honeypot/durable rate limit/idempotency. Inbox search/status/read/assignment/notes/replies/archive/restore/audited authorized deletion. Email only when configured; reuse notifications, separate from complaints/Q&A.

## 5. Citizen experience — Stage 2
Prioritize complaints/tracking/notices/dashboard; mobile navigation/actions honor controls. CMS-managed homepage sections show sourced published summaries.

Bengali categorized/paginated `/search` covers requested public entities, excluding private/drafts by policy/query. Improve `/my`, guest receipt copy/PIN guidance without forced signup; user-scoped caches/read receipts/own conversations. Accessible Bengali labels/focus/skip link/large targets/status symbols. Standard loading/error-retry/empty/success states, finite timeout, no fake progress.

## 6. Additive models — Stages 3–6
Reuse wards/villages/representatives/projects/financial records. New entities only for missing relationships:
- Representatives: preserve person IDs; optional English name/biography/area/public contacts. Linked historical terms with position/dates/election source and multi-ward reserved seats. Separate verification/publication; never infer incumbency from old records.
- Projects: slug/reference/category, documented coordinates/location/authority, actual completion/released funds/progress/workflow. Editable categories; append-only progress and dated before/during/after photos/documents/sources. Validate ward-village consistency/dates/0–100 progress.
- Finance: financial years/categories/funding authority; ledger classification budget/allocation/release/income/expenditure, project/ward/village/scope/period/source/document/date/author/workflow. Private notes/evidence separate; material published edits return to review.
- Shared reviews/sources: reviewer/date/recommendation/reason/evidence; public-approved assets distinct from private evidence.
- Contact: private messages/reply/note history; private durable throttling/idempotency records.

Finance rules: decimal money; missing ≠ zero. Allocation/release/actual expense separate. Confirmed totals: published approved verified only; unverified labelled separately. Exclude drafts/rejected; no project/ledger double-counting or row-cap totals. Balance only matching fund/scope/period with sufficient data. Public CSV/printable PDF.

Add wards/detail, representative/detail/former terms, project/detail/progress/gallery and report views; preserve `/budget`. Ward/village pages link existing relationships and verified documents/updates. Lazy maps only with documented coordinates; charts compare compatible verified figures, no unsupported rankings.

## 7. Technical permissions, storage and recovery
Reuse capabilities enforced by SQL/RPC/server, mirrored in UI. Super Admin: final approvals/settings/inbox/deletion/team/audit. Editor: permitted drafts/media, not sensitive publication. Reviewer: evidence/recommendations. Moderator: explicit tasks, no default finance. Representative: assigned updates. Resident: own records. Guest: public/PIN. No elevated signup or blanket staff widening.

Complaint files untouched. Public-approved media public only if allowed, otherwise controlled delivery; evidence private with authorized expiring signed links. Validate signature/type/size/count/path. No private previews in search/SEO/notifications.

Add grants/RLS/indexes/audit/versions; remove duplicate audit trigger. No destructive schema. Snapshot IDs/policies/files; backfill known data only. Rollback restores code/revisions without deleting data.

## 8. Acceptance, cost and missing inputs
Complexity/credit: CMS/security/finance very high; reps/projects/role tests high; UX/maps medium–high. Verify each stage; no numerical estimate promised.

Test desktop/tablet/320/360/375/390/430px, populated/loading/empty/offline/errors/keyboard. CMS edit→preview→publish→public readback covers text/image/footer columns/contact/pages/SEO. Contact→private inbox; reps→terms/publish/archive; projects→progress/photos/sources; finance→verified totals/deduplication/CSV/PDF. Add concrete rule tests.

Direct API/RLS/storage tests for every role; complete Phase 4.1 staff click-through using disposable approved accounts. Regress complaints/PIN/chat/notes/evidence/Q&A/notifications/CMS/controls. Compare original IDs/files/relationships; clean disposable tests only, retain audits.

Unique leaf SEO/OG/noindex; meaningful HTTPS sharing images. Indexed/paginated SSR-safe public reads, caching, optimized lazy media/maps.

Need real contacts/hours/logo/socials and sourced leadership/projects/finance/coordinates. Leave unknowns absent. Email needs sender domain; check storage policy/test-account permissions during implementation. No credentials or invented facts. Final report separates completed/tested/blocked work.
