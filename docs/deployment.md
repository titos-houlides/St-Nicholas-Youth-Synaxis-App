# Manual static deployment

The project remains compatible with the existing manual Netlify upload workflow. It has no build command, framework adapter or generated runtime bundle. No deployment was performed as part of Phase 1.

## Runtime package

The upload folder must contain index.html, manifest.webmanifest and sw.js directly at its top level, the entire assets/ directory, and recordings/ with any approved local media. Preserve directory names, filename case and nesting. Do not upload only index.html or flatten assets/.

Exclude .git/, .local-test/, credentials, local environment files, tests/, scripts/, docs/ and generated reports from the runtime package. .gitignore controls Git tracking; it does not automatically filter a manual upload. Never package secrets.

## Before an approved release

Run validation and serve the assembled upload folder locally. Check every screen, asset, worker, manifest and offline case. Test an existing installed PWA upgrading on the same origin; a clean install alone is insufficient. Keep a copy of the prior complete deployment for rollback. Cache transitions may require temporary old-path compatibility assets, which are not included in this Phase 1 tree.

Keep the existing domain, protocol, manifest start_url/scope and root service-worker location. Changing origins changes browser storage and sessions. Do not change Supabase schema, policies, users or Storage objects for this restructuring. No Netlify configuration or account settings were inspected or changed.

See pwa-issues.md for release risks. No redirects or SPA rewrite are needed for the existing in-memory navigation. Do not connect automatic Git deployments as part of this milestone.
