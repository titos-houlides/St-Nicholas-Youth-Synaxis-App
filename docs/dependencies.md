# Dependencies and provenance

The application has no installed npm runtime dependencies. Existing remote dependency URLs and versions were preserved:

| Dependency | Existing source / use |
| --- | --- |
| Supabase JavaScript 2.118.0 | jsDelivr UMD script; client, authentication, content and Storage |
| tus-js-client 4.3.1 | jsDelivr; resumable larger uploads |
| lamejs 1.2.1 | jsDelivr worker import; local MP3 encoding; original LGPL-3.0 attribution retained |
| Google Fonts | GFS Didot, Noto Sans and Noto Serif stylesheet |
| greek-namedays | Fixed and moving JSON from the existing GitHub master URLs, with jsDelivr fallbacks |

The name-day datasets are mutable upstream references; Phase 1 does not pin or replace them. Local data and browser caches provide only the existing fallback behavior. External hymn/audio/source links remain unchanged. Remote availability was not certified.

Prayer source links in app.js reference iml.cy. Imported calendar metadata retains digdata.gr provenance, source archive paths, review flags and supplied rubric details. Saint-day source links reference saint.gr; qualifying audio reference links use glt.goarch.org. Preserve all distinctions between commemorations, name days, hymn attribution and editorial verification.

All images and startup assets are preserved, including supplied photographs and logo. No license grant is inferred. Obtain appropriate permission for recordings, photographs and source material before redistribution. Do not remove source attribution or review flags during future refactoring.
