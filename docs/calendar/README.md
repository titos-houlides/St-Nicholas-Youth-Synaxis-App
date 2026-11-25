# Saints Calendar ownership

The runtime Saints Calendar data lives in `assets/js/data/calendar/`. The Events/Activities Calendar remains a separate feature and is unchanged.

```text
assets/js/data/calendar/
  saints.js                 original curated records
  saints-additional.js      original additional curated records
  saints-bulk.js            original imported Menaion layer
  saints-rubrics.js         original rubric/provenance enrichment
  saints-editorial.js       canonical presentation identities and hymn associations

docs/calendar/
  README.md
  editorial/                evidence, monthly review snapshots and progress
    batches/
    screenshots/
    progress.json
    annual-coverage.json
    annual-coverage.md
  reviews/                  presentation audits and regression evidence
    project-organization/   current structural regression results
```

## Runtime pipeline

`index.html` loads the first four source scripts in the exact order shown above, then `saints-editorial.js`, then the existing Events, recordings, administration and application scripts. All scripts remain classic scripts. No fetch, framework, build tool or asynchronous data dependency was added.

The first four files remain byte-identical to the approved state. They assemble `window.SAINTS_CALENDAR`. The fifth exposes `window.SAINTS_CALENDAR_EDITORIAL`: fixed/movable feast metadata, display aliases, nameday endpoints, generic heading vocabulary, and guarded per-date relationships. It does not rewrite source records or liturgical texts. The application retains rendering, calendar calculations and interaction handlers; its approved native date control and card markup are unchanged.

There is one current owner of each reviewed relationship: `SAINTS_CALENDAR_EDITORIAL.days["MM-DD"]`. Its `guards` bind the relationship to the original source row count, file, incipit and mode. Its `subjects` identify the cards and refer to existing `records` and `hymns` by index. A missing or changed guard declines the mapping; an unchecked common hymn does not establish personal attribution.

The formerly embedded editorial table and superseded overlapping special-case tables were removed from `app.js`. November 26's existing approved mapping was moved into the same canonical table. A regression test compares the full presentation model for every one of the 366 dates to approved commit `54a5a16`, including identities, order, labels, hymns and provenance.

## Future editorial work

Extend the existing `days` entries rather than creating new folders, replacement calendar versions, or parallel saint datasets. For a verified new hymn that genuinely requires a source-layer addition, use the existing calendar system, retain provenance and review the four-layer merge order before changing it. Never invent or normalize the original Greek text.

Record source, decision, confidence, limitations and permission considerations in `editorial/batches/`. Earlier `subjects` arrays in those files are retained historical evidence snapshots, not runtime authoring inputs. Add a new evidence record when a decision changes; do not rewrite earlier review history. `node scripts/editorial-progress.mjs` validates the canonical table against the latest snapshots and updates the documentation ledger; it never emits or overwrites runtime mappings.

The annual review still has 122 individually documented unresolved records. Organization does not resolve their identity or attribution limitations. See [annual coverage](editorial/annual-coverage.md).

## Validation

Run `node scripts/validate.mjs`. Calendar organization checks preserve source hashes, the approved presentation across all 366 dates, original script order, native picker markup, stylesheet and Events boundaries. The additional data script is included in the existing service-worker precache; its lifecycle, cache name and fetch strategy are unchanged.

To compare the approved application with this organization in local Chrome:

```powershell
$env:REVIEW_REF='54a5a16'
$env:REVIEW_DIR='docs/calendar/reviews/project-organization'
$env:REVIEW_DATES='11-25,11-26,07-12,02-29'
node scripts/browser-smoke.mjs --compact-calendar --preserve-calendar
```

The browser blocks external application requests. Real mobile OS dialogs, other browser engines and live production authentication/database operations are outside this isolated regression check.
