<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
 
- Audit entries snapshot actor identity and field-level before/after changes at write time; owner-only views resolve legacy identities through existing RLS. Why: history remains attributable without exposing staff identities publicly.

- Public writes (complaints, questions) go through SECURITY DEFINER RPCs (`submit_complaint`, `submit_question`, `track_complaint`); complainant PII lives only in `complaint_private`. Why: keeps private data out of public tables and lets RLS stay read-only for anon.
- The single super admin is claimed once via `claim_super_admin()` RPC; it refuses when one exists. Why: no signup path can create admins.
- CMS content (pages, homepage sections, menu items, media metadata) is database-driven with staff-write RLS; public routes render only published/enabled rows and fall back to built-in defaults when tables are empty. Why: the owner edits site content from the dashboard without redeploys.
- Team invites and account activation go through `src/lib/team.functions.ts` server functions that verify the caller is super_admin before touching the admin client. Why: privileged auth operations must never run from the browser.
- Only super_admin may change `complaints.is_published` (enforced by the `guard_complaint_publish` trigger). Why: reviewer recommendations must never become final publication decisions.
- Complaint chat (`complaint_messages`) is citizen-visible; `complaint_notes` and `complaint_reviews` are staff-only. All writes go through security-definer RPCs (PIN-verified for guests). Why: internal discussion must never leak into citizen-facing data.
- New signups receive only the `resident` role via `handle_new_user`. Why: public registration must never grant elevated permissions.
- PIN verification (track/link/message/feedback) locks for 15 minutes after 5 failures. Why: tracking numbers must not become a brute-force path to private complaints.

- Phase 5 civic public views use one SSR-safe published-data server function with page scopes under the shared civic query prefix, and search uses a bounded published-only database function; private contact submission uses a service-only validated RPC with durable throttling. Why: prevents private data from entering public rendering and search.
- Financial totals are computed from unique published verified ledger records, with separate allocation/release/expense measures and unknown-value handling. Why: avoids unsupported totals and duplicate project accounting.
- Contact text is stored as keyed text-only blocks in a reserved CMS page; its fixed renderer preserves the original markup, and server role checks plus a database trigger restrict mutations to Super Admin. Why: editable copy must not redesign the page or bypass authorization, while existing CMS draft/version/audit behavior remains reusable.
- Fixed-layout editorial copy uses a reviewed stable-key manifest and published-content provider; existing settings/Contact fields retain their original owners, while drafts and revisions are private and writes use owner-checked RPCs. Why: unifies prefilled editing without duplicate active sources or exposing drafts.
- Website draft previews load only through an authenticated Super Admin server function and apply only while the preview parameter is active. Why: preview links and cached drafts must not expose unpublished copy to citizens.
- Guest complaint linking matches private email only after Auth email confirmation, and never reassigns an owned complaint. Why: unverified signup addresses cannot claim private citizen records.
- Admin navigation and section rendering share a permission mapping loaded from role_permissions; owner-only server operations remain owner-only. Why: permitted staff menus must open without weakening privileged RPC authorization.
- Civic/CMS write RLS uses each module's `has_permission` check; project/finance publication and reserved Contact triggers remain owner-protected. Why: dashboard grants must match storage access without enabling final decisions by staff.
- Site images and documents share a media upload/picker with bucket-status checks; complaint evidence stays in its private bucket with explicit reviewer access. Why: permanent public links must never point to private or temporary files.
- Deleting civic parents cascades only owned history; financial records and citizen questions/answers retain their content with nullable parent links. Why: parent cleanup must not erase independent accountability records.
- News collection: DB lease plus atomic candidate/AI budget RPCs; Gemini-only, durable pause, no auto-replay; owner-guarded publication; human edits win. Why: no double spend, auto-publish or overwrite.
- Private evidence signing uses the existing evidence-role allowlist plus session-scoped exact complaint reads before loading privileged storage; PIN access resolves its own folder and signs only listed file basenames. Why: general content-staff status must not bypass private storage authorization.
- Finance CSV exports neutralize untrusted text separately from finite numeric amounts. Why: spreadsheet formulas cannot be planted through text while legitimate negative ledger values remain numeric.
- Public SSR queries use a per-request QueryClient with the official SSR-query integration and shared query keys; public-only reads have bounded timeouts/retries and write actions never auto-replay. Why: browser hydration starts with the same published data without duplicate fetches or infinite loading.
- Website content publishing invalidates both public copy and its underlying public settings/Contact queries. Why: short-lived query freshness must not mask owner edits or draft/public separation.
- Notifications use one user-scoped snapshot query; only the persistent bell polls, and private refreshes pause in hidden tabs. Why: accurate counts without duplicate polling.
- Citizen assistant: public server fn, published facts only, allowlisted links, per-client limit, no storage. Why: grounded, no leaks.
- Citizen form guards use signed timing and service-only atomic counters. Why: reject forged identities and concurrent quota bypass.
