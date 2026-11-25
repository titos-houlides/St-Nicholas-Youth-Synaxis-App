# Persistent annual editorial work

The approved UI, native date control, CSS, Events Calendar and original source datasets remain unchanged. This directory records factual identities and supported links to **existing** local Greek hymn records; it does not import new hymn texts or grant reuse rights.

## Current annual status — 2026-11-24

February–December were processed continuously in eleven monthly batches, with local commits and focused checks after each month. January's historical review below is retained. Four earlier variants were subsequently resolved by reusing explicit personal or feast evidence found during the annual review.

All 389 distinct frozen queue rows are now individually classified: 250 resolved, 17 legitimate collectives, and 122 reviewed but unresolved. The source-only queue covers the originally flagged 321 dates; adding the overlapping hymn queue covers 324 dates. No queue record remains pending. Including 22 surrounding already-linked rows, the ledger documents 411 rows, of which 379 were reviewed in this continuation from `1c1e98d`.

267 of the 389 initially unlinked hymns now have supported associations. The other 122 retain specific reasons and sources, without invented attribution or edited Greek text. There are also 254 identified cards without a supported local hymn; this separate count includes saints whose personal hymn is absent from the supplied dataset. The annual editorial work is **not fully resolved**.

See [the consolidated coverage report](annual-coverage.md), [machine-readable results and exact unresolved rows](annual-coverage.json), and [full automated results](annual-validation.txt). All 18 automated tests passed. Actual Chrome rendered all 366 dates, checked native-picker keyboard/fallback behavior and offline reload, and confirmed four Events screenshot pairs and both approved November 25 captures pixel-identical to `1c1e98d`. Screenshot evidence is in [annual-coverage](screenshots/annual-coverage/).

To continue research, filter `progress.records` for `status === 'reviewed-unresolved'`; `counts.nextSourceRecord === null` means no unreviewed source queue item remains, not that every attribution is resolved. Prefer the evidence already recorded in each batch before new searches. Keep a verified independent identity visible even when its hymn remains unlinked. No push, merge, deployment or production database operation is part of this workflow.

## Resume safely

1. Read `progress.json`. Its `sourceQueue` and `hymnQueue` are frozen from commit d731422: 386 unresolved source rows and 389 unlinked hymn rows, respectively. They overlap; do not add those counts together.
2. Start at `counts.nextSourceRecord` in calendar order. Pending, resolved, legitimate-collective and reviewed-unresolved are distinct states. A reviewed unresolved decision must include an evidence-backed reason, not merely lack of time.
3. Consult `batches/*.json` for sources, per-row decisions, confidence, limitations, copyright notes and historical display snapshots. Runtime relationships now have one canonical owner: `assets/js/data/calendar/saints-editorial.js`. Extend its existing `days` entries for verified corrections; record new evidence in an audit batch, without modifying earlier evidence snapshots or creating parallel runtime datasets.
4. Run `node scripts/editorial-progress.mjs`. It checks every source fingerprint, updates the documentation ledger, and validates the canonical runtime mappings against the latest evidence snapshots. It does not generate or overwrite runtime files. The original four source layers retain their required order, followed by the editorial data script.
5. Run focused `node --test tests/editorial.test.mjs` checks and commit each completed editorial batch. For a continuous annual review, defer repeated browser captures and the full suite to consolidated validation: `node scripts/audit-presentation.mjs`, `node scripts/validate.mjs`, the Chrome command below, then `node scripts/report-editorial-coverage.mjs`. Preserve the final browser results with the screenshots.

Example browser run:

```powershell
$env:REVIEW_REF='1c1e98d'
$env:REVIEW_DIR='docs/calendar/editorial/screenshots/annual-coverage'
$env:REVIEW_DATES='02-03,07-12,08-06,08-15,08-30,09-17,11-09,11-21,11-24,11-25,12-25,12-31'
node scripts/browser-smoke.mjs --compact-calendar
Copy-Item .local-test/browser-results.json docs/calendar/editorial/screenshots/annual-coverage/browser-results.json
node scripts/report-editorial-coverage.mjs
```

The browser blocks external application requests and checks all 366 dates, native-picker keyboard/fallback behavior, unrelated screens and pixel-identical Events captures. Screenshots use fallback fonts and do not certify actual mobile OS dialogs or live Supabase operations.

## Evidence rules

- Every reviewed original record has a source URL, decision, correction, confidence/evidence and unresolved limitation.
- Separate identity/attribution confidence from exact-edition verification. An official translated troparion can corroborate subject and mode without certifying every accent in the supplied Greek text. Preserve that text byte-for-byte.
- Do not attach a feast hymn to a saint just because both occur on the same day. Do not attach a plural/collective hymn to independently named individuals without explicit support.
- Do not copy newly found hymn texts or translations without established permission. The consulted GOARCH pages can carry explicit reproduction restrictions. Its parish-worship PDF terms are not blanket commercial/public redistribution permission. OCA text is copyrighted. Existing local-source permission remains a separate question.
- An identified saint can correctly have no local personal hymn. That missing local hymn is documented separately from resolution of the incorrectly filed original row.

## Batch 01: January 2–7

Five queued dates, seven source/hymn rows individually resolved. The Seventy Apostles remain a source-supported collective; other identified saints are separate cards. Theophany forefeast, eve and afterfeast are distinguished. Seven existing local hymn links are restored without copying or modifying a hymn. Saints whose personal hymns are absent remain grey-labelled.

Tests: 15 passing; Chrome renders all 366 dates and Events captures remain pixel-identical in four viewport/state comparisons. Frozen source queue remaining after this batch: 379 rows; frozen hymn queue remaining: 382 rows. Next row: January 8, index 0. January as a whole is not yet complete; annual work is not complete.

## Batch 02: January 8-14

Seven dates, nine reviewed rows: seven frozen source rows and eight frozen hymn rows resolved, plus one already-linked outside-queue row documented. The January 10 bishops remain separate and both access their explicitly source-supported shared hymn. The Sinai/Raithu Fathers retain their legitimate collective and Greek January 13 transfer; the two martyrs remain separate without borrowing that hymn. January 14 is the Theophany apodosis. All original Greek text is preserved, including textual anomalies.

Validation: 15 tests pass; Chrome checks all 366 dates, native-picker keyboard/fallback behavior and four pixel-identical Events pairs. Remaining frozen queues: 372 source rows and 374 hymn rows. Next: January 16, row 0.

## Batch 03: January 16-31; January queue complete

Fourteen dates, sixteen reviewed rows: all fifteen remaining January source/hymn queue rows resolved, plus the already-linked Anastasius row outside the queues. Distinct named saints have separate cards, including Athanasius/Cyril, Xenophon/Mary/Arcadius/John, and Cyrus/John, with explicitly supported common-hymn access and no duplicate group cards. Clement's episcopal hymn is not borrowed for Agathangelus. Xenia is disambiguated as the Roman saint. Relic translations have specific feast identities. Liturgical variants and local textual anomalies are documented without rewriting the originals.

January totals across batches 01-03: 25 originally flagged dates, 29 frozen source rows and 30 frozen hymn rows reviewed/resolved (overlapping queues), including two legitimate-collective source rows; two additional already-linked rows documented. No January queue entry remains pending or reviewed-unresolved for identity/attribution. This does not certify exact Greek critical editions, all source licensing, or a complete Synaxarion.

Validation: 16 tests pass; Chrome renders all 366 dates, checks native-picker keyboard/fallback behavior, offline reload and four pixel-identical Events pairs. Original data, CSS, approved picker and unrelated screens remain unchanged. Screenshots use fallback fonts and emulated viewports; actual mobile OS dialogs and other browser engines are not certified.

Annual remaining work: 296 flagged dates, 357 pending source rows and 359 pending hymn rows; no remaining row has been dismissed simply for lack of time. Next source row: 02-01:0. The annual editorial review remains incomplete; Saint Paisios and later fixed-feast reviews have not been completed in these January batches. Resume in calendar order using progress.json.
