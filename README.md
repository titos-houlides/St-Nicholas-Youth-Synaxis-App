# St Nicholas Youth Synaxis App

A vanilla HTML, CSS and JavaScript Progressive Web App for the Saint Nicholas Youth Fellowship, Saint Nicholas Church, Patras, Greece.

Includes Orthodox prayers, Small Compline, the Akathist Hymn, saints and feast-day calendar, favorites, reader preferences, events, recordings, and restricted Supabase administration. Some prayer categories are intentionally marked as forthcoming.

## Run locally

Open this folder in VS Code. With Live Server installed, right-click the root index.html and choose **Open with Live Server**. Always serve the project root, not assets/. Keep the same hostname and port when checking stored preferences or PWA upgrades.

Alternatively run:

~~~powershell
python -m http.server 8000 --bind 127.0.0.1
~~~

Open http://localhost:8000. No npm installation or build is required. Do not open index.html using file://.

## Layout

- index.html, manifest.webmanifest, sw.js: root document and PWA entry points.
- assets/css/style.css: original stylesheet, including current typography fixes and legacy overrides.
- assets/js/app.js: existing application, still a classic script.
- assets/js/admin/admin.js: existing Supabase, administration and audio integration.
- assets/js/data/: prayers and initial events/recordings; calendar/ owns all Saints Calendar data and editorial relationships.
- assets/js/workers/: MP3 conversion worker.
- assets/images/, assets/icons/, assets/startup/: original visual assets.
- recordings/: optional approved local audio; remote Supabase Storage is separate.
- docs/: operational and architecture documentation; calendar/ holds calendar evidence and audits; history/ preserves release notes and integrity evidence.
- scripts/, tests/: local Node.js validation; never loaded by the application.

## Validate

With Node.js 22 or later (tested with 24.21.0):

~~~powershell
node scripts/validate.mjs
node scripts/browser-smoke.mjs
~~~

The second command requires a local Chrome installation and uses an isolated local profile with external requests blocked. See docs/testing.md for its limitations.

## Recording view counters

Recording cards include a discreet eye/total. Counting requires ten seconds of actual playback and the separately approved backend activation. See [activation, permissions and local test results](docs/recordings/view-counter/README.md). The Supabase backend was activated on 2026-11-25; the live frontend remains unchanged until the owner uploads it. See the [activation report](docs/recordings/view-counter/activation-2026-11-25.md).

## Supabase and offline use

The existing browser publishable key, project URL, authentication configuration, bucket, queries, and upload behavior are retained. Never add service-role keys, passwords, private tokens, browser profiles or session exports. Access control depends on server-side Supabase policies, which this restructuring does not audit or modify.

The installed application caches same-origin assets. Remote content, audio, fonts and CDN libraries are not guaranteed offline. Existing PWA limitations are documented in docs/pwa-issues.md.

## Documentation

- [Architecture](docs/architecture.md)
- [Saints Calendar structure and editorial workflow](docs/calendar/README.md)
- [Development and Git workflow](docs/development.md)
- [Manual deployment](docs/deployment.md)
- [Testing](docs/testing.md)
- [Dependencies and content provenance](docs/dependencies.md)
- [Existing PWA issues](docs/pwa-issues.md)
- [Changelog](CHANGELOG.md)

The application remains build-free, with classic scripts and no framework or ES module migration. Calendar data is separate from rendering logic. First publication is prepared for one private repository with only a remote `main` branch; local preservation branches are not publication targets. Publication and production operations still require the requested approval.

## Content and reuse

Preserve polytonic Greek exactly. Existing calendar review flags and source attributions remain intact. No new license or permission to redistribute photographs, recordings or liturgical source material is asserted. Review the original release notes and obtain the relevant permissions before redistribution.
