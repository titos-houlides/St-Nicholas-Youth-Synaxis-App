# Phase 1 validation results

Date: 2026-11-24. Baseline commit: f2e7aa8, retained on main and tagged baseline/pre-structure. File-organization commit: 65e87ff. Work remains on refactor/project-structure; no merge or remote publication.

## Preservation

- All 49 original files have an inventory entry and mapped destination; 45 were relocated.
- 44 original files are byte-identical. This includes all seven Greek/data scripts, the complete stylesheet, all 21 image/icon assets, the MP3 worker and all historical release notes.
- Five original files differ only by the exact recorded reference replacements: index.html, manifest.webmanifest, sw.js, app.js and admin.js. The worker cache-name bump is included in the recorded replacements; lifecycle and network behavior are unchanged.
- Baseline Git objects match the original SHA-256 inventory. Loaded-data SHA-256 comparisons match for every exported dataset and calendar metadata object.
- Prayer counts remain 19 Small Compline sections, 15 standalone prayers and 30 Akathist entries. Calendar counts remain 366 days and 491 saint/hymn records.
- The complete current stylesheet and all app.js logic apart from its image URL are preserved, including the latest local Akathist typography and first-letter changes. No earlier release was used to overwrite local work.

## Automated command results

`node scripts/validate.mjs`: passed. Five tests cover original-file preservation, loaded-data equality, exact-case references and script order, local HTTP asset serving, and modeled PWA behavior. Syntax checks include 11 application JS files, six local tooling/test MJS files, and the inline HTML script. Common credential-pattern scanning passed. This scan is not a guarantee against arbitrary secret formats; the existing Supabase browser publishable key remains intentional.

`node scripts/browser-smoke.mjs`: passed using installed headless Chrome, an isolated profile, and the Chrome DevTools Protocol. The restricted process sandbox prevented renderer initialization; the successful run used authorized process access. Application HTTPS requests were blocked before navigation. No production database requests or writes were performed.

Programmatic baseline/current comparisons matched at a 390 by 844 viewport for:

- Home, Small Compline, full Akathist and all four stases.
- A standalone prayer, saints calendar, February 29, events, recordings and favorites.
- Rendered screen text, full prayer HTML and selected computed styles, including first-letter styles.
- Favorite, reader-font and font-size persistence after a real document reload.

No unhandled JavaScript exceptions or missing local HTTP resources were recorded. The current service worker registered with the expected scope under the isolated comparison URL. Same-origin versioned scripts and CSS were present in the runtime cache after warm-up. With browser networking set offline, the application reloaded and opened the Akathist successfully.

The comparison uses programmatic application functions, not a complete sequence of physical pointer/touch interactions. It does not compare screenshots or prove pixel-identical layout on every viewport. Fonts used their browser fallback because external requests were blocked. Separate URL scopes were used for the two versions; this is not a same-scope old-to-new installed-PWA upgrade test.

## Still requiring manual verification

- iPhone Safari and Android Chrome touch behavior, actual PWA installation and native startup images.
- Full responsive visual review with online Google Fonts, especially polytonic first-letter rendering and all reader-font choices.
- Existing installed PWA update on the same origin/scope with an old tab open. Old-path compatibility is a release consideration; no compatibility copies were introduced.
- Live Supabase login/logout, authorized/unauthorized account presentation, remote content, playback/download and external data/source availability. No live mutation tests were run.
- Local audio decoding/conversion, cancellation, actual worker encoder initialization and resumable uploads. These paths are preserved by exact-source comparison but not exercised end to end.
- An assembled manual Netlify upload package. Structure and HTTP paths are compatible, but no account inspection, upload or deployment was performed.

See [testing.md](testing.md) for manual steps and [pwa-issues.md](pwa-issues.md) for existing caching and upgrade limitations. Browser profiles/reports are generated under ignored .local-test/ and are not committed. No Phase 2 module extraction has begun.
