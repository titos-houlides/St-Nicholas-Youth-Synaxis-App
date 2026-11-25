# Annual presentation model and consistency review

**Status: implementation and full 366-date rendering audit performed; annual source normalization is NOT complete.** There are 321 dates with unresolved source rows. This report supersedes the earlier card-grouping and coverage claims. The native date picker and all CSS are unchanged from approved commit 7ac9bea.

## Root cause across the complete pipeline

1. saints.js establishes a small curated calendar; saints-additional.js appends records and suppresses exact hymn duplicates. After these stages, 21 dates and 50 records exist.
2. saints-bulk.js merges imported Menaion records into the same arrays. Its deduplication uses a normalized 96-character hymn prefix, not subject identity. The assembled result has 366 date keys and 491 records, including records without hymns.
3. saints-rubrics.js matches imported hymn prefixes (72 characters) and enriches headings. It reports 457 candidate rubric entries and 441 matches. For many generic headings, dedication is the entire day commemoration. A separate feast hymn can receive that same paragraph prefixed with “Ἑορτὴ τῆς ἡμέρας”. These are source-label fallbacks, not independently identified saints or feasts.
4. CAL_MAJOR_FIXED is a separate curated reference table. Previously it contributed notes without subject identity and could repeat source commemorations.
5. The previous display grouped raw dedication/name text. It therefore turned fallback paragraphs into subjects and treated alternate hymn labels, spelling/case variations and synthetic feast prefixes as different subjects. A nonempty hymn did not establish its individual attribution.

Source datasets and their loading/enrichment algorithms remain unchanged. Their pre-presentation prefix deduplication is an inherited limitation: this work cannot certify that the raw archive contains no additional distinct material suppressed before assembly.

## Consistent model

Every date now passes through the same calSaintCards presentation function. It returns:

| Field | Meaning |
| --- | --- |
| id | Stable date/type/canonical-subject identity; independent of array position |
| date | Original MM-DD key |
| type | saint, feast, collective, afterfeast, apodosis or unresolved |
| displayName | Source-backed Greek name, without an automatically prepended generic label |
| status | identified or unresolved; not a claim of independent editorial certification |
| hymns | Original assembled record indices with supported relationships |
| records | Source-row accounting indices; every original row remains accounted for exactly once |
| provenance | Original names, headings, dedications, archive paths, URLs and review/verification flags, or an explicit mapping reference |
| reason | Why the entity is identified or why source review is required |

There is no fuzzy personal-name, comma/conjunction or shared-hymn matching. Identity relationships are limited to exact complete supported subjects within a date and closed, reviewed aliases: Nestor's case forms, Protection of the Theotokos, Anastasia of Rome, the five martyrs on November 2, and alternate hymns of the Three Hierarchs/Nilus. The inherited candidate parser remains a source-adaptation stage; generic outputs no longer become public saint identities.

Known independent subjects use explicit, provenance-backed relationships. This is a small registry inside a universal model, not the whole annual solution. If a guarded source mapping no longer matches its expected records, it falls back to unresolved evidence rather than guessing a hymn attachment.

The fixed-reference table identifies otherwise unresolved days only when there are no identified subjects. It is never blindly appended beside existing cards, where wording variants could duplicate them. Exhaustive reconciliation of a fixed reference with a partially identified day remains editorial work.

## Rendering and preservation

Only identified model entities produce saint/feast cards. Unresolved rows are grouped as source evidence and preserved inside the expandable sources section, with their exact original names/dedications also recorded in the audit. They are not relabeled as generic “feast of the day” cards. When no subject is safely identified, the screen explicitly says that entries need identification and directs the reader to sources.

**This changes visibility deliberately:** ambiguous combined descriptions no longer appear as saint cards. Their preservation in sources is not successful normalization and does not mean the saints or hymns are absent. Dates with uncertain imports can have no identified cards. This limitation is itemized rather than concealed.

The detailed hymn page, liturgical texts, date picker and card styling are untouched. Existing review flags remain unchanged. Unsupported joint hymns are not assigned separately to individual saints merely to populate buttons.

## Mandatory examples and evidence

- **November 24:** Clement of Rome and Peter of Alexandria have separate identities. The unrelated generic feast-label duplicate becomes the specifically identified afterfeast of the Entrance. The local plural saints' hymn remains unassigned to either individual; both show the grey missing-hymn message. [GOARCH calendar](https://www.goarch.org/chapel/calendar?month=11&year=2026) independently lists the two saints and the afterfeast. [DCS](https://digitalchantstand.goarch.org/goa/dcs/p/s/2026/11/24/ma/gr-en/se.m11.d24.ma.pdf) corroborates the saints.
- **January 10:** Gregory of Nyssa and Dometian of Melitene are separate identities, alongside the specifically identified Theophany afterfeast. Original record 1 is the Theophany hymn, not a second version of their joint commemoration. [DCS synaxarion](https://dcs.goarch.org/goa/dcs/h/s/2026/01/10/h91/gr-en/index.html) identifies the two saints independently. Source Nov/Jan archive provenance is retained in the model.
- **November 25:** Catherine, Mercurius and the Entrance apodosis remain separate with the same styling, texts and hymn access. See annual-coverage.md for the source research.
- **Multiple hymns:** Nestor, the Three Hierarchs, Nilus, Anastasia of Rome and Protection of the Theotokos retain their supported hymns without duplicate subject cards.
- **July 12:** the source-supported Proclus/Hilary group and Paisios are separate model entities. No unrelated martyrs' hymn is attributed to Paisios.

No newly sourced hymn text was imported and no new reuse permission is asserted.

## Annual results and exact outstanding work

| Measure | Result |
| --- | ---: |
| Dates examined in the model and rendered in Chrome | 366 |
| Dates with no unresolved source rows | 45 |
| Dates retaining unresolved source rows | 321 |
| Identified presentation subjects | 130 |
| Unresolved presentation entities | 321 |
| Original source rows within unresolved entities | 386 |
| Duplicate source/display candidates consolidated | 31 |
| Source collective entries retained | 23 |
| Existing hymn records without supported links | 389 |

The “45” measure means only that the model accounts for the supplied rows without an unresolved entity. It is not proof of complete saint coverage, a fully verified liturgical calendar, or independent certification of all group classifications. The 31 consolidated candidates include redundant source-evidence rows; they are not 31 deleted saints. The 23 source collectives retain existing grouped treatment; their genuine collective versus independent treatment is explicitly queued for review in collective-review.md.

Resumption inspection confirmed that the usage-limit interruption occurred before staging or committing: HEAD remained at 7ac9bea and all implementation/report changes were still in the working tree. No completed implementation was restarted. The model audit and complete automated/browser regressions were rerun before the final local commit. All 491 original source rows remain accounted for, including the 386 rows requiring further source review; 389 unlinked hymn records is a separate measure and is not a count of missing texts.

Four known dates have reliably separated subject registries: January 10 and November 24 (new), November 25 and November 26 (retained). Other dates benefit from the universal identity/evidence separation and reviewed alias relationships. **Remaining ambiguous entries are not declared fixed.**

Artifacts:

- [All 366 model results, relationships and unlinked hymn indices](presentation-audit.json)
- [Exact itemized unresolved entries, by date, record, heading, dedication and source](unresolved-presentation.md)
- [Retained collective entries requiring classification review](collective-review.md)
- [Actual Chrome rendering results for all 366 dates](rendered-presentation-audit.json)

Reproduce model reports with `node scripts/audit-presentation.mjs`. The audit reviews the previously flagged dates by enumerating their actual source rows and current disposition; it does not pretend that automated classification replaces historical/liturgical source review. Independent resolution of the 321 remaining dates, all 23 collective classifications, missing fixed-reference relationships and 389 unlinked hymn records remains incomplete.

## Regression verification

`node scripts/validate.mjs` passes 13 tests, covering original-data SHA-256 integrity, mandatory cases, representative dates from all twelve months, model IDs/provenance, exactly-once source accounting, supported hymn indices, unchanged native picker, Events/non-Saints isolation, paths, HTTP assets and PWA behavior.

With `REVIEW_REF=7ac9bea`, `node scripts/browser-smoke.mjs --compact-calendar` renders all 366 keys in leap year 2028 and checks unique visible IDs, exact displayed names, complete supported button lists, grey missing-hymn labels, visible card geometry and retained unresolved disclosures. Representative screenshots cover mobile/desktop, the mandatory examples and February 29. Events open/closed screenshots remain byte-identical at both 390px and 900px; Events navigation behavior also matches. Existing keyboard/native-picker/fallback checks continue to run.

Real-device native dialogs, online fonts and live Supabase behavior are outside this local blocked-network browser run. No source datasets, CSS, approved date picker, Events code, prayers, Akathist, administration, recordings, navigation, manifest or service worker were modified. No merge, push, deployment or database changes were performed.

## Review screenshots

| Date / width | Before | After |
| --- | --- | --- |
| November 24 / 390px | [Before](audit-11-24-390-baseline.png) | [After](audit-11-24-390-current.png) |
| January 10 / 390px | [Before](audit-1-10-390-baseline.png) | [After](audit-1-10-390-current.png) |
| November 25 / 390px | [Before](audit-11-25-390-baseline.png) | [After](audit-11-25-390-current.png) |
| November 24 / 900px | [Before](audit-11-24-900-baseline.png) | [After](audit-11-24-900-current.png) |
| January 10 / 900px | [Before](audit-1-10-900-baseline.png) | [After](audit-1-10-900-current.png) |
