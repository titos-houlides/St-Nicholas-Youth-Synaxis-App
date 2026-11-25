# Compact Saints Calendar review

Current data-model status: [Annual presentation model and itemized unresolved work](presentation-model.md). The native date control is unchanged; annual source normalization remains incomplete.

Latest UI: [Native date control review](native-date-control.md). The custom Saints grid has been removed completely; current screenshots compare against commit 7a74637.

**Superseded acceptance status:** see [the correction and annual coverage report](annual-coverage.md). The current work is not fully complete: annual source normalization and missing-hymn rights verification remain unresolved. The refreshed before screenshots now use feature commit `02cba4d`, not the original Phase 1 snapshot.

Branch: `feature/compact-saints-calendar`, based on `refactor/project-structure`.

Only Saints Calendar presentation code and scoped styles change. Prayer and calendar data files, the full hymn page, all Events code, existing CSS rules, nameday fetching/caching, Supabase integration, administration, recordings, manifest and service worker are unchanged.

## Result

- Compact selected-date header and collapsible picker, with 34-pixel square cells and 3-pixel gaps.
- One main section, **Ἅγιοι ἡμέρας**, containing compact cards. Every record in every calendar day is represented, including entries with review flags and no hymn.
- One hymn opens the existing full page. Multiple supported hymns are available through a small disclosure on the same card. Both Nestor hymns are grouped using an explicit alias between the existing curated nominative name and checked genitive source heading. No fuzzy matching or shared-hymn inference is used.
- Generic or unchecked imported headings do not establish an individual hymn attribution. Such records remain visible with **Δεν βρέθηκε απολυτίκιο** rather than an unsupported button. Source wording, original headings and review metadata remain in the data; the full hymn page retains its existing review notes.
- Compound source records remain compound; the UI does not invent individual identities or divide a source heading into unsupported saints.
- Nameday UI is removed. Its integration remains intact. Commemorations, feast references, source files, external ecclesiastical links and an explicit collection-limit note are retained inside a compact source disclosure.

## Screenshots

Chrome screenshots use blocked external requests and browser fallback fonts. The before version is served directly from the `refactor/project-structure` Git snapshot. These are viewport captures, not full-page screenshots.

| Screen | Before | After |
| --- | --- | --- |
| Saints, closed picker, 390 px | [Before](saints-closed-390-baseline.png) | [After](saints-closed-390-current.png) |
| Saints, open picker, 390 px | [Before](saints-open-390-baseline.png) | [After](saints-open-390-current.png) |
| Saints, closed picker, 900 px | [Before](saints-closed-900-baseline.png) | [After](saints-closed-900-current.png) |
| Saints, open picker, 900 px | [Before](saints-open-900-baseline.png) | [After](saints-open-900-current.png) |
| Events, closed picker, 390 px | [Before](events-closed-390-baseline.png) | [After](events-closed-390-current.png) |
| Events, open picker, 390 px | [Before](events-open-390-baseline.png) | [After](events-open-390-current.png) |
| Events, closed picker, 900 px | [Before](events-closed-900-baseline.png) | [After](events-closed-900-current.png) |
| Events, open picker, 900 px | [Before](events-open-900-baseline.png) | [After](events-open-900-current.png) |

All four Events before/after PNG pairs are byte-identical, establishing pixel-identical captures at these viewports. Events expand, month navigation and day selection also produce matching rendered output before and after.

## Validation

Run:

```powershell
node scripts/validate.mjs
node scripts/browser-smoke.mjs --compact-calendar
```

- Nine Node tests pass, including all five existing regression checks. Integrity checks retain the original baseline and explicitly verify unchanged Greek datasets. Feature boundary checks compare against the Phase 1 branch; only the Saints rendering section may differ, and every added CSS selector is scoped under `.compact-saints`.
- Browser checks pass: picker expand/collapse and date selection, square-cell dimensions, opening the existing hymn page, opening each of Nestor's two hymns, unchanged non-Saints rendering and hymn page, preference persistence, service-worker registration, and warmed offline reload/Akathist navigation.
- No unhandled JavaScript exceptions or missing local assets were recorded. External requests are blocked; no production Supabase reads or writes are needed.
- A common-pattern credential scan and JavaScript/inline-script syntax checks pass.

The prior snapshot-only checks for app.js and style.css now inspect their preserved Phase 1 versions; feature-specific tests separately enforce the exact allowed differences. Existing inventory and migration-map files were not rewritten to conceal the redesign.

## Manual follow-up

Review actual iPhone/Android touch interactions, online Google Font appearance and native installation on real devices. This desktop Chrome test does not certify those environments or live authentication/media behavior. Existing PWA limitations remain documented in ../../pwa-issues.md; this feature makes no PWA changes.

No merge, push, GitHub publication, Netlify deployment, dependency upgrade or production database modification was performed.
