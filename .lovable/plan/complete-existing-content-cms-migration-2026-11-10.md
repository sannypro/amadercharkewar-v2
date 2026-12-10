# Complete existing-content CMS migration

## Goal
Make the website’s existing editable text available, already filled in, under **Admin → সব ওয়েবসাইট কনটেন্ট**. Preserve the exact current wording, design, links, images, routes and working features. This correction is required before Phase 5 can be called complete.

## Findings so far
- Located 27 public content route files, plus the citizen dashboard and shared header, navigation, footer and public components.
- Captured the current rendered text on 19 public pages and reference images for the homepage, Contact and Services.
- The existing CMS contains one published Contact content page with nine keyed text blocks, three settings records, no homepage-section records and no menu records. Existing version history is present.
- Many other displayed strings still come from frontend defaults and arrays; creating an editor did not migrate those values.
- The Contact Page already contains an administrator-edited paragraph, different from the old default. Keep that saved paragraph, its record ID and its existing renderer.
- No content or database changes have been made by this audit.

## 1. Complete the inventory before migrating
- Inspect every public route, shared public component, static array, label, placeholder, description, empty state, accessibility label and relevant citizen-dashboard label.
- Produce a checked-in item inventory: stable key, page, section, label, source location, exact original value, content type, current source and destination.
- Include existing link/media references without moving or deleting files. Identify dynamic values and existing CMS entries separately so the same content does not gain competing sources.
- Explicitly classify exclusions: authentication rules, security-critical messages, application constants, permissions, calculations and private citizen/staff data. Keep these in code.
- Count individual editable fields, not repeated appearances of the same field. Record repeated placements in the mapping.

## 2. Preserve data and save the actual existing values
- Capture a targeted snapshot of affected CMS records and a data-preservation baseline before writes; do not claim a full database backup was taken. Lovable Cloud daily backup inventory is not available through the tools.
- Extend the existing CMS with a keyed text-content collection and private revision history where existing page/settings models cannot safely represent individual fixed-layout fields.
- Register existing Contact/page/settings/menu content as references to their existing records instead of copying it into a second active source.
- Save exact extracted text with idempotent, insert-only seeding. Never overwrite administrator edits on reruns. Preserve the original static reference separately from the live value.
- Store actual content values, not empty replacement entries. Do not seed on website loads or through a public endpoint.
- Verify every saved value and inventory count before switching its public renderer.

## 3. Add the owner’s unified content editor
- Add **সব ওয়েবসাইট কনটেন্ট** to the existing control center, accessible only to Super Admin.
- Organize and filter by page, section, component and type; provide search across labels and current content.
- Prefill existing saved content. Display published value, draft, status, last update and editor attribution.
- Support draft saving, preview, publishing and restoring a previous revision as a draft. Publishing a restored draft remains an explicit action.
- Preview changes in the actual unchanged public page, using an authenticated, owner-only preview read path. Never make unpublished drafts accessible through public reads or URL parameters alone.
- Preserve existing specialist editors while routing both editor surfaces to the same saved value.

## 4. Switch rendering without redesign
- Load published content through a shared SSR-safe read and query cache; bind stable keys directly into the existing text nodes and attributes.
- Preserve current markup, paragraphs, inline links, classes, order, icons and conditional sections. Do not replace fixed-layout pages with generic blocks.
- Keep dynamic civic records, counts, personal information and status logic separate from editable copy.
- Maintain the restored Contact Page’s layout and current saved text exactly.
- Retain a controlled original-value fallback for loading failures, but record missing/error states and show them in the owner inventory. A fallback is not proof of successful migration.
- Validate editable links and media references; preserve route availability and secure protocols. Do not convert internal security-sensitive destinations into freely editable fields.

## 5. Verify and report
- Check every inventory item has a saved value, correct public binding and prefilled editor.
- Run owner edit → draft → preview → publish → public refresh → revision restore checks; confirm unrelated items remain unchanged and restore test edits.
- Test anonymous/non-owner denial of writes and preview reads, and draft non-disclosure through public reads.
- Compare baseline wording and desktop/mobile page images, especially Contact, footer and homepage. Exercise empty and populated conditional views without leaving invented civic facts in public data.
- Test repeatable seeding, persistence, Bengali text, formatting, safe links, failed loads and missing records. Verify stored edits remain authoritative independently of frontend defaults.
- Deliver a page-by-page report with discovered, migrated, already-dynamic, excluded, admin-editable and verified counts. Include exact reasons for any remaining work; do not report 100% until all intended items pass.

## Technical approach
- Use additive database changes, explicit grants, row-level security, audited/versioned writes and server-side Super Admin validation. No destructive schema changes.
- Public reads project only published safe content; drafts and revision snapshots use a separate authenticated read path.
- Reuse the existing Contact content page, settings, CMS page workflow and bearer middleware. Use application server functions rather than separate hosted functions.
- Keep a reproducible inventory and idempotent seed artifact in the project. Apply content writes through the database data tools, not schema-only migration commands.
- Add focused tests for write permissions, draft/public isolation, revision restoration, safe URLs, missing-value reporting and seed non-overwrite behavior.

## Scope boundary
This work completes the requested content migration and editor correction only. It does not redesign pages, create civic facts, modify complaint protections or configure outgoing email.