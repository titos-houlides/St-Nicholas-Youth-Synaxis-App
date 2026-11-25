# Calendar organization review

Reviewed 2026-11-25 against approved state `54a5a16`. Runtime verification commit: `5925137`.

The four original calendar scripts retain their exact bytes and order. All fixed/movable feast metadata, display aliases, nameday endpoint configuration and guarded editorial relationships now live in `assets/js/data/calendar/saints-editorial.js`, loaded immediately after the original layers. Current mappings have one runtime owner; historical audit snapshots are preserved under `docs/calendar/` and do not generate runtime files.

## Reviewed structure

```text
project/
  index.html, manifest.webmanifest, sw.js
  README.md, CHANGELOG.md, .gitignore, .gitattributes
  assets/
    css/style.css
    js/
      app.js                     rendering, routes and existing application behavior
      admin/admin.js             existing administration integration
      data/
        prayers.js, events.js, recordings.js
        calendar/
          saints.js
          saints-additional.js
          saints-bulk.js
          saints-rubrics.js
          saints-editorial.js
      workers/mp3-worker.js
    images/, icons/, startup/
  recordings/
  docs/
    calendar/README.md
    calendar/editorial/          progress, evidence batches, annual report, screenshots
    calendar/reviews/            presentation and structural regression evidence
    history/                    original release notes and integrity baseline
    architecture.md, development.md, deployment.md, testing.md
    dependencies.md, pwa-issues.md, validation-results.md
  scripts/                      local validation and audit tooling
  tests/                        local regression and integrity tests
```

No new runtime versions, update folders or parallel calendar datasets were introduced. Existing original source layers remain intact. Technical tooling and test files remain in their existing technical directories. All local Markdown links were checked after the documentation moves.

## Validation

- 22 automated tests pass; [full output](automated-results.txt).
- All 366 complete calendar presentation models match the approved state.
- Original prayer/calendar/event/recording values and original calendar source hashes are unchanged.
- Actual Chrome renders all 366 dates; 12 Saints screenshot pairs and four Events pairs are pixel-identical. Native picker keyboard, fallback, date updates and warmed offline reload pass; [browser output](browser-results.json).
- A local isolated clone has only `refs/heads/main`, no tags and no remote. All 22 tests and progress validation pass without local historical branch names; [clone output](main-only-clone-results.txt).
- HTML gains only the editorial script tag. Service worker gains only its precache entry; its strategy, cache name, scope and lifecycle are unchanged.
- Common credential patterns were scanned successfully; this is not proof that arbitrary secrets are absent.

## Publication status

Nothing was published, merged, deployed or changed in the production database. No remote is configured. The reviewed publication target is one PRIVATE repository, `St-Nicholas-Youth-Synaxis-App`, with only remote `main`; no historical feature branch or tag is a publication target. Local recovery branches were preserved. Original approval-before-publication instructions remain in effect.

GitHub CLI is not available on PATH. Follow [local development/publication instructions](../../../development.md) for browser-based CLI authentication; never send credentials in chat.

## Remaining limitations

- The existing 122 unresolved editorial records remain unresolved; no saint, feast, hymn association or liturgical text was edited in this organizational task.
- Browser checks use real Chrome with emulated 390/900 viewports and blocked external application requests; real mobile OS dialogs, other engines and live production authentication are not certified.
- A main-only full clone passes integrity tests; shallow clones without historical commit objects cannot run those historical comparisons.

The machine-readable inventory, source hashes and validation details are in [structure-review.json](structure-review.json).
