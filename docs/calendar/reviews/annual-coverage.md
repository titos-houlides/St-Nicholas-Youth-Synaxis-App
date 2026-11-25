# Correction review and annual coverage audit

This report supersedes the earlier review's acceptance claims. **The full annual normalization requirement is not complete.** No claim is made that 366 date keys constitute a complete Synaxarion.

## Implemented corrections

- Responsive seven-column picker, bordered square cells, 2px gaps, maximum 320px grid width. At 390px viewport cells are about 44px square. On narrower screens they shrink with available width; 44px is not guaranteed below that width. Navigation buttons are 40px touch targets. Existing today/selected-day rules remain distinct.
- Removed the hymn-dot class from Saints date cells and suppressed its pseudo-element within the Saints scope.
- Picker closes after clicking a date or choosing an exact date; selected-date header and ARIA state update. Month/year browsing leaves the picker open.
- November 25 has separate Catherine, Mercurius and Entrance-apodosis cards. Catherine links to original record 1; apodosis links to original record 0; Mercurius has no local verified hymn. No text is copied between feast dates.
- November 26 has source-backed full labels for Alypius the Stylite and Nikon Metanoeite, retaining their respective records and hymns.
- July 12 adds a Paisios commemorative card, without attaching the unrelated local martyrs' hymn.
- The full hymn page, all seven original datasets and all prayer text remain unchanged. Curated mappings contain only labels and original record indices, guarded by expected hymn incipits to prevent silent remapping after an import reorder.

## Evidence and hymn investigations

| Case | Finding and evidence | Status |
| --- | --- | --- |
| November 21 Entrance | Already present with the complete local hymn and original GOARCH source URL in the curated saints layer. | No new hymn needed; browser verifies existing button. |
| November 25 apodosis | Original Nov_25 commemoration explicitly names the apodosis; record 0 contains the Entrance hymn. [GOARCH DCS November 25 Liturgy](https://digitalchantstand.goarch.org/goa/dcs/h/s/2026/11/25/li3/gr-en/index.html) explicitly assigns the feast apolytikion, Mode 4, on this apodosis. | Existing record linked to a distinct apodosis card, not Catherine. |
| November 25 Catherine | Record 1 explicitly names Catherine within its hymn; original tone is plagal first and model is retained. The same dedication and hymn are corroborated by the DCS Liturgy above. | Existing hymn recovered through presentation mapping. |
| November 25 Mercurius | Original commemoration names him but no corresponding local hymn exists. [GOARCH commemoration](https://www.goarch.org/chapel/saints?contentid=308) confirms his identity/date and provides a hymn entry. | No Greek hymn imported: exact polytonic source, musical metadata and reuse clearance remain unresolved. |
| July 12 Paisios | Local dataset has one generic Proclus/Hilary hymn and no Paisios record. [GOARCH](https://www.goarch.org/chapel/saints?contentid=2497), [OCA](https://www.oca.org/saints/lives/2026/07/12/100401-venerable-paisios-of-the-holy-mountain), and [GOARCH DCS July 12](https://digitalchantstand.goarch.org/goa/dcs/h/s/2026/07/12/h91/gr-en/index.html) corroborate the commemoration. Saint.gr lists a Greek hymn, but variants occur across sources. | Commemorative card added; exact Greek edition, tone/model and reuse permission for a new hymn remain unresolved. |
| November 27 James the Persian | Local record exists with a generic heading, review flag and full hymn. | Preserved, but not promoted to a verified individual attribution without source-specific corroboration. |

No newly researched hymn texts were imported. Online accessibility is not a reuse license. No fresh permission is asserted for previously supplied material either. Existing source/review flags are preserved, including those on the two newly mapped November 25 hymn records; attribution verification does not constitute final editorial or licensing clearance.

## Full 366-key source audit

Run `node scripts/audit-calendar.mjs`. [annual-coverage.json](annual-coverage.json) contains every key, original commemoration, source URL, mapped card, source record indices, accessible hymn indices, unlinked hymn indices, and review counts. It also audits every entry in the application's fixed-major-feast table.

Current totals:

- 366 date keys and 491 original records.
- 455 presentation cards after conservative grouping and targeted corrections.
- 384 cards have no supported hymn button under the current attribution rules.
- 391 existing hymn records are not linked by those rules. These are **not 391 absent texts**; they require attribution review or are covered by unresolved generic headings.
- 318 dates trigger broad combined/unresolved-label candidate detection. This intentionally includes single-commemoration labels beginning with “Μνήμη” and legitimate joint groups. It is a triage queue, **not a finding that 318 dates must be split**.

The original pipeline supplies 21 curated days before the bulk Menaion merge expands it to 366. Rubric enrichment decorates existing records; it often stores the entire day commemoration as a dedication. That fallback must not be treated as proof of individual identity. A checked rubric is not necessarily a verified dedication. All original records remain represented; no punctuation-based splitting or shared-hymn identity matching was introduced.

Of the application's 51 fixed-major-date entries, 27 currently have no supported hymn button: 01-07, 01-18, 01-25, 02-10, 03-09, 04-23, 05-21, 06-30, 07-17, 07-20, 07-22, 07-26, 08-29, 09-17, 09-26, 10-18, 11-08, 11-09, 11-13, 11-14, 12-04, 12-05, 12-12, 12-15, 12-20, 12-26, 12-27. These dates are an explicit outstanding attribution queue, not claims that the texts are absent.

Final browser run: requested-date card-count assertions passed; picker selection closed the disclosure; date cells were square and dot pseudo-elements absent. All four Events before/after PNG pairs were byte-identical at 390px and 900px with open/closed picker. No missing local assets or unhandled exceptions were recorded. The six requested-date screenshot pairs at both widths were generated and November 25 was visually inspected to confirm three separate cards. Online fonts and real touch-device screenshots remain unverified.

## Unfinished requirements

1. Independent source-backed normalization for the remaining annual candidate queue. The report enumerates it but does not replace editorial review. Some combined paragraphs still appear as cards where individual identities have not been reliably mapped.
2. Classification of every remaining entry as individual, legitimate group, feast or apodosis. Explicit new mappings distinguish these types; the remaining generic source labels are not certified classifications.
3. Full source-by-source audit of major saints not in the current dataset and of major feast apodoses. The fixed-feast table audit is limited to the application's existing list; it is not an external completeness check.
4. Missing-hymn import for Paisios, Mercurius and other unsupported cases, pending edition/attribution and reuse verification.
5. Real-device touch, online font and native installed-PWA verification. No PWA infrastructure was changed.

## Tests and screenshots

`node scripts/validate.mjs` runs ten tests, including all original regression checks, original dataset digests, non-Saints source isolation and the new November mappings.

For screenshots against the previous feature implementation:

```powershell
$env:REVIEW_REF='02cba4d'
node scripts/browser-smoke.mjs --compact-calendar
```

The review runner captures the requested November 21/25/26/27, July 12 and February 29 at 390px and 900px, in addition to open/closed picker and unchanged Events comparisons. External application requests are blocked. The generated before/after images are stored beside this report. Browser interaction assertions cover picker close-on-selection, square dimensions, absence of dots, hymn opening, and multiple Nestor hymns.

No merge, push, deployment or production Supabase changes are part of this work. This is a reviewable correction with explicit unfinished annual data work, not full acceptance of the original Definition of Done.
