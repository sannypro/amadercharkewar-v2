# Existing-content CMS migration report

## Results
- 27 public leaf route modules inspected, plus the citizen dashboard and shared components.
- Initial discovery: 585 source occurrences (includes metadata, conditional UI, security text and dormant content; not 585 visible editorial fields).
- 466 registered editor entries: 448 independent copy entries, 9 existing setting references and 9 existing Contact block references.
- Initial 444 independent copy values were read back and matched their exact migration references; four additional parameter-safe fragments were saved without overwriting existing keys.
- No blank saved copy values were found. Existing owner-edited Contact wording is preserved.
- 22 standard public pages checked on desktop and at 440 × 697: 44 nonblank/overflow checks, no page errors.
- Super Admin workflow verified with a real saved homepage heading: prefilled editor, private draft, actual-page preview, publish, refresh, restore as draft, republish original.
- Owner-edited Contact paragraph was read back in the editor. No verification draft remains.
- 22 regression tests passed; preview build passed.

## Page/component registration checklist
“Registered” means saved and available in the unified inventory. It does not imply every conditional field was individually edited, published and restored.

| Page / component | Registered fields | Public rendering check |
|---|---:|---|
| AnnouncementPopup | 1 | Conditional/detail path: full per-field verification pending |
| CivicViews | 59 | Conditional/detail path: full per-field verification pending |
| OwnConversation | 6 | Conditional/detail path: full per-field verification pending |
| PageBlocks | 1 | Conditional/detail path: full per-field verification pending |
| PublishedList | 3 | Conditional/detail path: full per-field verification pending |
| SiteLayout | 31 | Desktop and mobile |
| __root | 8 | Conditional/detail path: full per-field verification pending |
| about | 11 | Desktop and mobile |
| auth | 16 | Desktop and mobile |
| budget | 4 | Desktop and mobile |
| complaints.home | 9 | Desktop and mobile |
| complaints.new | 31 | Desktop and mobile |
| contact | 11 | Desktop and mobile |
| documents | 8 | Desktop and mobile |
| emergency | 18 | Desktop and mobile |
| home | 34 | Desktop and mobile |
| my | 23 | Conditional/detail path: full per-field verification pending |
| news | 8 | Desktop and mobile |
| notices | 8 | Desktop and mobile |
| p.$slug | 4 | Conditional/detail path: full per-field verification pending |
| privacy | 11 | Desktop and mobile |
| projects | 4 | Desktop and mobile |
| projects_.$id | 3 | Conditional/detail path: full per-field verification pending |
| questions | 11 | Desktop and mobile |
| representatives | 4 | Desktop and mobile |
| representatives_.$id | 3 | Conditional/detail path: full per-field verification pending |
| reset-password | 7 | Desktop and mobile |
| search | 20 | Desktop and mobile |
| services | 22 | Desktop and mobile |
| terms | 7 | Desktop and mobile |
| track | 40 | Desktop and mobile |
| villages.$slug | 24 | Conditional/detail path: full per-field verification pending |
| villages.home | 10 | Desktop and mobile |
| wards | 3 | Desktop and mobile |
| wards_.$id | 3 | Conditional/detail path: full per-field verification pending |

## Preserved ownership and safety
- Existing settings and Contact blocks remain the active owners of their content; inventory entries reference them rather than superseding owner edits.
- Unique stable keys and conflict-safe seed statements prevent re-seeding from resetting existing copy.
- A targeted in-database CMS snapshot was captured; this is not a full database backup.
- Drafts, revisions, preview and writes are restricted to Super Admin. An anonymous preview URL did not expose draft content.
- Source fallbacks remain for failed content loads; they are not proof that missing entries have been migrated.
- Existing images, links, CMS page blocks, menus and civic records retain their current management paths; no image files were moved.

## Not yet fully verified / completion limits
This migration is NOT certified 100% complete.
- Each of the 466 fields has not individually completed the edit/publish/public-readback/restore cycle. The verified cycle covers a representative homepage heading; Contact prefill was checked separately.
- Conditional citizen conversations, complaint detail states, announcements, dynamic CMS pages, civic detail records and root errors need populated-state per-field verification.
- 110 initially protected source occurrences remain in code after four fragments became editable. Most are authentication, privacy guarantees, validation, status identities or machine-readable export schema. Two metadata suffixes and one upload-error fragment were retained rather than falsely marked migrated.
- Nine dormant Contact-form strings are excluded because the restored Contact page has no such form.
- Exact all-page pixel equality and a redeployment readback were not performed in this verification pass.
- Database counts at final inspection are 9 wards, 20 villages, 0 complaints, 7 profiles and one Super Admin. These differ from older conversation baselines; this task did not delete complaints or create profiles. Do not claim preservation of those older counts without reconciling the change.
- Media/link reference inventory is not a complete field-by-field management audit.
