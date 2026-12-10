# Phase 4 — Citizen Complaints, Communication, Q&A & Notifications

## Goal
Complete the complaint lifecycle: upgraded submission, citizen accounts, private per-complaint chat, assignment + reviewer workflow with Super Admin final authority, controlled publication, archive/restore/delete, Q&A management, a role-aware notification center, satisfaction feedback, and email notifications — all additive, preserving every existing record.

## Database (additive migrations)

**Extend existing:**
- `complaint_status` enum: add `received`, `info_requested`, `archived`
- `complaints`: add `citizen_id` (account owner), `assigned_to`, `priority`, `archived_at`, `deleted_at`, `delete_reason`
- `complaint_private`: add `email`, `failed_pin_attempts`, `pin_locked_until`
- `questions`: add `status` workflow (new/under_review/draft_answer/awaiting_approval/answered/published/rejected/archived)

**New tables (GRANTs + RLS):**
- `complaint_messages` — citizen-visible chat per complaint (sender_type: citizen/moderator/reviewer/super_admin)
- `complaint_notes` — internal staff notes, never citizen-visible
- `complaint_reviews` — reviewer recommendations (approve/reject/request info), never final
- `complaint_feedback` — 1–5 rating + answers, one per complaint
- `notifications` — per-user events with read status, type, link

**Functions (security definer):**
- Upgrade `submit_complaint` — categories, ward, email, attachments metadata
- `link_complaint(tracking_no, pin)` — claims a guest complaint for a verified account, audit-logged
- `post_complaint_message` — citizen (account or guest PIN) / staff paths with role checks
- `verify PIN` with rate limiting: lock after 5 failed attempts for 15 minutes
- Notification triggers: new complaint/question/message/status change → rows for the right roles
- Final-decision guard: only super_admin sets resolved/rejected final states or publishes (extends existing trigger)

**Storage:** private `complaint-evidence` bucket; citizens read/write only their own complaint folder, staff read all; type + size validation.

## Email
Check the email-domain status first. If a verified domain exists: scaffold app-email templates and send complaint confirmation (with tracking no. + PIN, once), status-change and message notifications from server functions. If no domain is configured, the structure is built and I'll report the one manual setup step — no simulated sends.

## Citizen side
- **Registration**: re-enable public email signup; new accounts get only the `resident` role (enforced in the signup trigger)
- **আমার ড্যাশবোর্ড** (`/my`): my complaints, status timeline, unread messages, notifications, link a guest complaint via tracking no. + PIN
- **Submission form**: 10 categories, ward + village, email, photo/PDF upload, anonymous choice; success screen shows tracking no. + PIN with copy buttons
- **Tracking page**: timeline, citizen-visible admin responses, chat (guest via PIN, citizen via account), feedback form after resolution

## Admin side (inside existing dashboard)
- **Complaints** rebuilt: list with search/filter/badges → detail view with chat, internal notes, assignment (super admin), reviewer recommendations, final decision + publication (super admin only), archive/restore/soft-delete, permanent delete with double confirmation + mandatory reason (super admin only, audit-logged, cleans up evidence files)
- **প্রশ্নোত্তর** management: inbox, draft answers (moderator), approval + publication (super admin), archive
- **Notification bell** in the admin header with unread count, panel with mark-read/mark-all, section badges with real counts, polling fallback (30s)
- **Feedback** stats view

## UX
Skeleton loaders, Bengali empty states, error states with retry, disabled duplicate submits.

## Verification
Typecheck + tests; Playwright: guest submit → track with PIN → chat; citizen register → link complaint; admin assign → reviewer recommend → super admin final decision + publish; Q&A answer publish; notifications counts; data-preservation counts (9 wards, 20 villages, existing complaints/questions/audit). Role-restriction tests via direct API calls where possible; anything I cannot test (e.g. real email delivery without a domain) will be reported as untested.

## Not in this phase
Phase 5 modules (projects/finance depth), realtime websockets (polling fallback instead), public feedback aggregation display beyond admin stats.
