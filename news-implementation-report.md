# News enhancement — partial implementation report

## Implemented and tested
- Existing NewsAdmin now opens an integrated news workspace with editable title/summary/body, attribution, category, locations, image/alt/caption, SEO and slug.
- Browser tested: draft save, owner publication, published edit remaining published, unpublish and confirmed deletion. Disposable test news removed; versions/audit remain.
- Both mandatory local sources visibly appear in the owner source manager; 16 source entries registered. No source activated without permission confirmation.
- RSS/Atom parsing, URL normalization, private-address rejection, local priority and duplicate similarity: 9 tests passed. Latest harness build: OK.

## Added, not fully verified
- Migration 0031 extends existing news and adds private sources/editorial/automation state and published redirects, grants/RLS, owner guard for collected publication, persisted collection lease/daily candidate bound and audit triggers.
- Secure manual collection, bounded feed fetches and private unprocessed drafts implemented, but actual runtime collection through an approved source is not yet verified.
- Public detail page and attribution/updated/AI disclosure added; public detail readback, redirects, version restoration and staff-denial flows remain unverified.
- Existing content_versions and audit retained. Restored content opens in preview for review/save; no separate version store.

## Not completed
- Gemini inference, quota recovery, configurable enabled AI controls: not implemented/enabled pending free-tier key/account and terms eligibility. No AI request or paid fallback was made.
- Scheduled callback and daily schedule: not implemented/enabled. Existing managed schedule helper is available; no existing schedules found.
- Responsible editor name resolution in news list, comprehensive field diff comparison, related-news relevance, homepage news integration, detail-search linking, full permission-matrix/restore/public tests remain outstanding.
- Current list is bounded to 500 admin / 50 public records; full news pagination remains outstanding.

## Sources
- আমার বিক্রমপুর: official feed declaration found; candidate HTTP 200, 10 RSS entries parsed. Pending publisher-permission confirmation, not Active.
- মুন্সীগঞ্জের সময়: site reachable; no declared feed discovered, Pending Feed Verification.
- District/union official portals: certificate verification failed; no bypass.
- Bangladesh National Portal, BSS, Prothom Alo, Daily Star, bdnews24: reachable, no declared feed discovered.
- Jugantor, Banglanews24, Jagonews24, Kaler Kantho, Bangladesh Pratidin, Samakal, Dhaka Post: HTTP 403 on initial check; no bypass.

## Costs / external input
No paid external dependency or new billing enabled. Existing Lovable Cloud usage may cost credits. Gemini must use a billing-disabled Google AI Studio project, with actual project quota and terms verified first. Current Google terms include age/region restrictions and unpaid-content product-improvement use; general public-site compatibility is not established. Collected content remains unpublished pending human approval.