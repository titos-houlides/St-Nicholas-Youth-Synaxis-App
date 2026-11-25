# Architecture

This is a build-free static PWA. Runtime scripts retain their original classic-script execution model and shared globals. No ES modules, frameworks or dependency upgrades were introduced.

## Startup order

index.html loads assets/css/style.css and then these scripts in order:

1. assets/js/data/prayers.js creates window.PRAYER_DATA.
2. assets/js/data/calendar/saints.js establishes curated records.
3. saints-additional.js adds curated records while suppressing exact hymn duplicates.
4. saints-bulk.js merges imported Menaion records using its existing normalized prefix matching.
5. saints-rubrics.js decorates matching imported records with original rubric information.
6. assets/js/data/calendar/saints-editorial.js supplies the canonical guarded calendar identities and hymn relationships without mutating the four source layers.
7. assets/js/data/events.js and recordings.js establish initial local content.
8. assets/js/admin/admin.js exposes window.SynaxisAdmin without starting it.
9. assets/js/app.js renders the application, initializes preferences, starts the integration, and registers ./sw.js on window load.

Do not change calendar order. Current assembled data contains 366 days and 491 saint/hymn records. Menaion metadata reports 457 candidates and 441 rubric matches; these are baseline facts, not a claim of independent editorial verification.

## Ownership and integration

app.js owns navigation, generated markup, prayers, calendar rendering/calculation, external name-day fetching, favorites, reading settings, and midnight refresh. admin.js owns Supabase initialization and public content loading as well as login, admin membership checks, dialogs, mutations, audio conversion and uploads. Remote content replaces the initial event and recording arrays after a successful load; synaxisRefresh updates the active affected screen.

Supabase tables: admin_members, synaxis_events, synaxis_recordings. Storage bucket: synaxis-audio. Storage object prefix: recordings/. None were changed. Authorization is enforced by existing backend policies; hiding buttons is not a security boundary.

## URL rules

HTML attributes and generated HTML URLs resolve from the root document. The classic Worker URL in admin.js also resolves from the document, so it explicitly uses assets/js/workers/mp3-worker.js?v=55. CSS relative URLs would resolve from assets/css/. Manifest icon paths resolve from the root manifest. The worker retains its absolute CDN importScripts URL. The service worker stays at root with the original registration URL and scope.

## Preservation and future work

The approved Saints Calendar rendering and Events behavior are protected against commit `54a5a16`. All runtime saint/feast/hymn data and editorial relationships belong in `assets/js/data/calendar/`; audit documentation belongs in `docs/calendar/`. See [calendar ownership](calendar/README.md) for the current pipeline and single-source rules. The editorial script is included in the existing PWA precache; no lifecycle, fetch algorithm, cache-name, registration or scope change was made for this extraction.

At the original Phase 1 checkpoint, style.css and all seven data scripts were byte-identical, and five original runtime files had path replacements: index.html, manifest.webmanifest, sw.js, app.js and admin.js. The later approved Saints UI adds scoped calendar styling. The current organization preserves that approved stylesheet exactly and relocates editorial data from app.js into one calendar script. The original seven data files remain byte-identical. The earlier migration cache-name bump is retained; fetching and lifecycle algorithms are unchanged.

history/baseline-inventory.json records every original path, size and SHA-256 plus digests of loaded data. history/migration-map.json records all destinations and the exact permitted replacements. The local baseline/pre-structure tag points to the original snapshot. No branch protection service is configured; the local tag is a preservation reference, not an access-control mechanism.

Responsibility extraction into core/, services/, views/, calendar/ and audio/ belongs to a separately approved Phase 2. No empty placeholder directories were added.
