# Existing PWA issues ? deliberately unchanged

Phase 1 updates moved paths and changes the cache name to synaxis-pwa-v65-1-no-page-zoom-structure-1 so a relocated asset list has a distinct cache. Registration remains ./sw.js; manifest start_url and scope remain ./; network-first fetch handling, skipWaiting, clients.claim and cleanup behavior are unchanged.

1. HTML and the MP3 worker use query-versioned URLs, while precache entries are unversioned. Default cache matching includes the query. A versioned request that has not previously succeeded online may miss the offline cache even if its unversioned counterpart was precached.
2. The 15 iOS startup images are not in the explicit precache list. They can be cached at runtime if fetched through the worker, but their initial offline availability is not guaranteed.
3. Cross-origin requests bypass this service worker. Supabase content/audio, Google Fonts, CDN libraries and external name-day data are not guaranteed offline. Existing localStorage datasets have their own fallback behavior.
4. Activation deletes every cache other than its current cache on the origin, including caches without an application-specific prefix.
5. skipWaiting and clients.claim allow immediate takeover of open pages. An old document can request an old asset URL after a new deployment has removed it. The restructured folder does not include compatibility copies at the old paths. A same-origin installed-PWA transition must be reviewed before deployment.
6. Failed registration is swallowed by the existing catch handler. Check the browser Application panel explicitly.

These are observed source-level limitations, not new Phase 1 fixes. A separate approved change should define cache URL consistency, application-scoped cleanup and safe update behavior. Do not silently add ignoreSearch, change lifecycle behavior, remove caching or force users to clear their stored data as part of relocation.
