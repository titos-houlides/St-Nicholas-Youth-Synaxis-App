# Recording view counter — Supabase active; frontend release pending

**Status 2026-11-25:** The authorized Supabase activation is complete. See [the activation report](activation-2026-11-25.md). The sections below retain the original preparation/activation procedure from commit bbec56c as historical reference; do not reapply the migration. No frontend deployment or GitHub push was performed.

The tiny eye/total sits beside the recording card's existing chevron, stays visible when collapsed, and uses only scoped grey styling. Native audio controls, downloads, year selection, administration, prayers, Saints and Events retain their existing behavior. Existing recordings show **0** until real counted plays are available; historical views are never backfilled or guessed.

## What counts

A view qualifies after ten accumulated seconds of actual playback for a published recording's stable Supabase UUID. The meter requires media progress as well as monotonic elapsed time. Pauses, waiting and seeks earn no credit; faster playback does not turn ten media seconds into ten listening seconds. Buffered audio may continue counting while a download is stalled. A backend ticket also cannot be completed until ten server-side seconds have elapsed.

One first-party, random session nonce and a compact first-party session-only seen list prevent repeat counting across reloads and tabs. Tab session storage preserves acknowledged/pending IDs, not titles or personal details. Nothing identifies an account, stores an IP/user-agent, fingerprints a device, or follows visitors across sites. Requests omit cookies to Supabase. The session cookies have no expiry and use SameSite=Strict and Secure on HTTPS; browser session-restore behavior remains browser-controlled. If storage is blocked or the small session-cookie capacity is exhausted, counting stops rather than risking duplicates; audio and public totals continue to work.

The server retains only an HMAC of the random nonce, recording UUID, random ticket and short-lived timestamps. Attempt/deduplication rows expire after 24 hours and are pruned on the next request; rate buckets are pruned after five minutes. An idle endpoint can retain expired rows until its next request. An optional scheduled cleanup can delete expired private rows if strict physical deletion deadlines are required. Aggregate totals contain only recording UUID and count. Supabase may retain its normal operational request logs; this feature does not add request/body/IP logging.

## Minimal backend and permissions

- `public.synaxis_recording_views`: persistent totals with RLS. `anon` and `authenticated` have SELECT only, and only for recordings currently published. Missing rows mean zero.
- `synaxis_view_private`: non-exposed ticket, deduplication and rate-limit tables. No public/anonymous/authenticated schema or table access.
- `public.synaxis_recording_view`: atomic, typed, SECURITY INVOKER RPC. EXECUTE is revoked from PUBLIC/anon/authenticated and granted only to service_role. It accepts no caller-supplied total or increment amount. No SECURITY DEFINER function is introduced.
- `supabase/functions/recording-views/`: dependency-free JavaScript Edge Function. It validates exact allowed origins, methods, a 1 KB body, UUIDs, fields and tickets; HMACs session nonces; calls only the restricted RPC with its server credential; and returns no secrets.
- Rate limits enforced together in PostgreSQL: **20 requests/session/minute, 120 requests/project/minute, 10 increments/recording/minute, 40 increments/project/minute**. Shared quotas and deduplication are protected by a transaction advisory lock; totals increment with an atomic UPSERT. Duplicated/ambiguous network retries cannot increment twice.

Anonymous counters are approximate playback statistics, not proof of unique people. A determined client can simulate playback or create fresh anonymous sessions; the server time gate and per-record/global caps bound that abuse without storing personal information. An Origin header is a browser boundary, not bot authentication. Stronger anti-bot guarantees would require a separately approved challenge/authentication or infrastructure policy. The public publishable key is not a secret and never authorizes writes to the totals table.

## Exact production activation — requires explicit approval first

Nothing below has been run against production. Only a read-only metadata query was used to confirm that `public.synaxis_recordings.id` is UUID and `published` is boolean. No existing recording row, policy, storage object or database setting was changed.

1. **Review/test the migration in a staging project.** Then, only with production approval, apply [20261125091829_recording_views.sql](../../../supabase/migrations/20261125091829_recording_views.sql) to project `svkeczjcbsgczvwyblmg` through the approved migration process, or its SQL Editor. It creates the aggregate table, private tables, read policy and restricted RPC in one transaction. Record migration version `20261125091829` in the deployment history. Do not substitute a broad schema reset, disable RLS, grant visitor UPDATE/INSERT, or push unrelated migrations. There is no historical-data seed.
2. **Set two Edge Function secrets** in that project's Dashboard → Edge Functions → Secrets:
   - `RECORDING_VIEWS_HASH_SECRET`: a fresh cryptographically random value of at least 32 characters. Generate it locally (for example, `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`), enter it directly in the Dashboard, and keep it out of Git and chat.
   - `RECORDING_VIEWS_ALLOWED_ORIGINS`: the exact deployed HTTPS origin(s), comma-separated, without a trailing slash or path; for example `https://YOUR-APP.netlify.app`. Add a custom domain explicitly if used. Do not use `*` or broad preview-domain patterns. Permit localhost only on an isolated development/staging endpoint.
3. **Deploy only the `recording-views` Edge Function** after approval. `supabase/config.toml` selects its JavaScript entrypoint and `verify_jwt = false`, so visitors do not need a user login. Server-only `SUPABASE_URL` and legacy `SUPABASE_SERVICE_ROLE_KEY` are injected by Supabase; check they are available in the hosted runtime. Never copy that service-role key into application assets, HTML, `.env` files committed to Git, browser storage, or client responses. The frontend reuses the existing publishable key and client.

   The pinned CLI's help was checked locally. Example production command, **not executed**:

   ```powershell
   npx.cmd --yes supabase@3.4.0 functions deploy recording-views --remote=svkeczjcbsgczvwyblmg --use-api --no-verify-jwt
   ```

   Authenticate locally and approve the CLI's hosted-change prompt. `--use-api` bundles server-side without Docker. Do not use `--prune` or deploy all functions. JWT verification is disabled only for this anonymous endpoint; the database RPC still requires its server role and the handler enforces validation, time and rate gates.
4. **Verify before releasing the frontend.** Public reads of `synaxis_recording_views` should work for published UUIDs; direct public writes and calls to `synaxis_recording_view` must fail. Keep the private schema out of Data API exposure. Check the function's allowed-origin preflight. A real ten-second play should add exactly one; replays/reloads/tabs should not add another for that browser session; unpublished/unknown UUIDs and early tickets must fail. Check rate-limit responses. No views are fabricated for these checks.
5. **Release the frontend separately, with approval.** The local implementation must eventually be deployed through the existing manual workflow to appear on the live site. No GitHub push, Netlify deployment, production migration, secret setting or function deployment was performed in this task. If the backend is absent/unreachable, cards retain zero or their last in-memory known total, and playback remains independent.

Supabase references: [anonymous/API-key function headers](https://supabase.com/docs/guides/functions/auth-headers), [function entrypoint configuration](https://supabase.com/docs/guides/functions/function-configuration), [server secrets](https://supabase.com/docs/guides/functions/secrets), [database function permissions](https://supabase.com/docs/guides/database/functions).

## Files and local verification

Runtime: `assets/js/recordings/recording-views.js`, scoped styles in `assets/css/style.css`, a mount call in `renderRecordings`, one optional public-client configuration call in `admin.js`, and its HTML/precache entries. No runtime packages, frameworks, prayer data edits or calendar data changes were introduced. Backend files stay under `supabase/`; this documentation and screenshots stay under `docs/recordings/`.

Run focused client/handler checks with:

```powershell
node --test tests/recording-views.test.mjs
```

The migration tests run in a temporary PGlite PostgreSQL engine, with no production connection. This test-only package is not a project/runtime dependency. To reproduce the full 40-test run:

```powershell
$viewTestTools=Join-Path $env:TEMP 'codex-synaxis-view-tests'
npm.cmd --prefix $viewTestTools install --no-audit --no-fund --save-exact @electric-sql/pglite@0.6.0
$env:SYNAXIS_PGLITE_MODULE=Join-Path $viewTestTools 'node_modules/@electric-sql/pglite/dist/index.js'
node scripts/validate.mjs
```

Without that opt-in module path, the isolated database suite is explicitly skipped. The original historical integrity tests still use the publication copy's local reference to the preserved original Git objects. No production SQL test query was executed.

Chrome regression command:

```powershell
$env:REVIEW_REF='a6474c8'
$env:REVIEW_DIR='docs/recordings/view-counter/screenshots'
$env:REVIEW_DATES='11-25,11-26'
node scripts/browser-smoke.mjs --compact-calendar --preserve-calendar --recording-views
```

Results: **40 automated checks passed, none skipped**, including six database security/timing/quota cases. Actual Chrome at 390 and 900 pixels used generated local WAV audio, verified pause/seek handling, real-time qualification at 2x playback, once-per-session behavior after reload, keyboard collapse, year switching and no overflow. The screenshot number **1 is synthetic test data**, not a production or historical count. Eight Saints and four Events screenshot pairs remained pixel-identical; unrelated page content/styles and warmed offline reload passed. All 366 Saints dates still render consistently. No external application requests were allowed.

See [automated output](automated-results.txt), [browser results](browser-results.json), [mobile zero state](screenshots/recording-counter-closed-390-current.png), [desktop expanded state](screenshots/recording-counter-open-900-current.png) and [mobile synthetic counted state](screenshots/recording-counter-counted-390.png).

Remaining verification: the hosted Deno/Supabase gateway and production/staging integration have not been deployed or tested; neither have real mobile OS audio controls or other browser engines. PGlite verifies PostgreSQL logic/permissions but does not replace a staging Supabase deployment or multi-client load testing. Existing audio availability, authentication and live content were not exercised against production.