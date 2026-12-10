# Stage 2 — Homepage and Frontend Performance

Scope is limited to Stage 2 of the remediation brief. No design, wording, colors, section order, permissions, database schema or hosting changes.

## 1. Measure first (baseline)
- Record before-numbers: real-user p75 (LCP 5.91s, FCP 5.73s, TTFB 4.20s), plus fresh lab runs (cold and warm, desktop and 440px mobile) for `/`, `/news`, `/complaints`, `/questions`, `/notices`, `/budget`, `/contact`.
- Break the request path into: server response, server-side data loading, HTML size, hydration, backend reads, image/font loading. Find what is actually slow before changing anything.

## 2. Homepage data coordination
- Homepage currently fires about 11 separate reads after the page appears (stats, villages, notices, projects, complaints, settings, sections, content copy, controls, menus).
- Load the above-the-fold data (settings, hero copy, stats) during server rendering through the route loader so the first HTML already contains it; keep below-the-fold lists loading in parallel.
- Remove duplicate identical requests shared between layout and homepage (same query keys).
- Public content freshness: short cache (about 30–60s) instead of 0, while admin publish/edit actions keep invalidating so owner edits appear immediately.

## 3. Layout stability
- Reserve fixed space for stat numbers, notice/project/complaint lists and the footer area while loading (skeletons with the same size as real content).
- Fix mobile news footer jump, and shifts on complaints, questions, notices and budget pages.
- Look into why `/budget` stays on loading placeholders (blocked Stage 1 CSV check) and fix the cause if it is a frontend loading issue.

## 4. Contact page hydration error (#418)
- Reproduce on repeated cold/warm loads, compare server vs client text, fix the real mismatch (likely the editable copy layer resolving differently on server and browser). No suppression.

## 5. Network failure handling
- Complaints, questions, notices, news, budget lists: show loading only while pending, a Bengali error message with a "আবার চেষ্টা করুন" button on failure, and keep "no items" separate from "could not load". Bounded retries for reads only.
- Complaint submission: button disabled while sending, no automatic resend, guard against double submit.

## 6. Verify and stop
- Before/after lab metrics for each page, hydration-error check, offline→online recovery test, existing test suite, build.
- Report with before/after evidence, then stop before Stage 3.

## Out of scope
Database indexes/queries (Stage 3), rate limits/spam, security policies, notification polling, search overfetch, hosting changes.
