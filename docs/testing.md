# Testing and acceptance

## Automated checks

Run node scripts/validate.mjs from the project root. It checks syntax (including the inline page script), scans common credential patterns, and runs Node built-in tests:

- Every original file is present at its mapped destination. Original Git objects match the inventory SHA-256; moved files are either byte-identical or exactly the listed reference replacements.
- The loaded prayer, calendar, event, recording and metadata digests match the original data.
- The original four calendar scripts retain exact bytes and relative order; the editorial data script loads immediately afterwards and is precached. Literal asset references, manifest scope/start URL and service-worker registration are checked.
- A local HTTP server serves referenced assets and versioned paths byte-for-byte.
- A mocked Cache API exercises worker installation, activation, online fetch, warmed offline fetch, cross-origin bypass, non-GET bypass and the existing query-string precache miss.

Run node scripts/browser-smoke.mjs for an isolated Chrome comparison of baseline and relocated application. It uses local files and blocks external requests, so it cannot validate live authentication or external dependency availability. See validation-results.md for the actual run status. Test browser profiles and reports stay in ignored .local-test/.

A passing pattern scan is not proof that arbitrary secrets do not exist. The Supabase publishable browser key is intentionally retained. No production database mutations are permitted in tests.

## Manual browser checklist

- Desktop Chrome/Edge, Android Chrome and iPhone Safari: compare home, fixed header/navigation, photograph, responsive layouts and startup presentation.
- Read Small Compline, the complete Akathist and all four stases. Inspect current polytonic first-letter rendering, red responses, line wrapping and font choices. Follow the internal Akathist link and confirm reading-position restoration.
- Toggle favorites, font size and reader font; reload and confirm persistence. Test settings close behavior and existing zoom restrictions.
- Saints Calendar: native date control, February 29, fixed/movable feasts, hymn/rubric details, external-source handling and name-day network failures. The Saints interface has no custom month grid or separate month/year navigation.
- Events: date picker, upcoming/empty states and remote content. Recordings: both academic years, expand/collapse, pause-on-collapse, playback and download filenames.
- Administration: read-only login/logout and role visibility may be tested manually with an existing authorized account. Do not save, upload, replace or delete production records. Full CRUD requires mocks or a separately approved test backend.
- Audio: select a local sample, inspect validation, conversion/cancellation and progress without saving/uploading.
- PWA: manifest/icons, registration, installability, standalone launch, online warm-up then offline reload and navigation. Inspect query-string misses separately from regressions.
- Upgrade: use the same origin/port for original and moved versions, retain an open old tab and existing storage, then reload with the new worker. The automated comparison of separate scopes does not replace this test.

Do not mark any manual interaction verified merely because syntax, hashes or mocked lifecycle tests passed.
