# Development

## Prerequisites

VS Code and Live Server, or Python 3 for a static HTTP server. Node.js 22+ and Git are needed only for validation. The runtime has no build step or package installation.

## VS Code Live Server

1. Open the project root folder in VS Code.
2. Install/enable the Live Server extension if needed.
3. Right-click root index.html and select Open with Live Server.
4. Confirm the address points to index.html at the server root, with assets/ beside it.
5. Open browser developer tools and check Console, Network and Application panels.
6. Keep hostname and port stable to preserve the same localStorage and service-worker origin. localhost and 127.0.0.1 are different origins.

Live Server can inject reload behavior. For precise cache and upgrade checks, use Python's plain HTTP server instead. Do not clear storage before testing an existing-install upgrade. Use a separate browser profile for clean-install checks.

## Editing content

Save UTF-8 without Unicode normalization or automatic reformatting of Greek datasets. The Git attributes intentionally disable automatic line-ending conversion to preserve original source bytes. Keep prayer/calendar data edits separate from architecture changes. Preserve existing IDs, storage keys, data order and source/review flags.

## Git workflow

The local baseline and refactoring branches preserve development history. The approved Saints work and calendar organization are on feature/compact-saints-calendar. Run node scripts/validate.mjs, inspect git diff, then commit a coherent change. Do not merge, publish, push or deploy without the requested approval. No remote has been configured.

For organization comparisons use git diff 54a5a16. Avoid checking out the baseline over uncommitted work; use a separate worktree or the isolated browser comparison script. Automated checks refer to immutable commits reachable in the current history, so a full clone containing only main needs no historical branch or tag names. Shallow source exports without those Git objects cannot run the historical integrity comparisons.

## First private publication

Review the current tree, tests and credential scan before approval. Publish only the approved HEAD to a private repository named St-Nicholas-Youth-Synaxis-App, using one explicit destination ref: main. Do not push all branches, mirror refs, or publish preservation tags. Local historical branches may remain for recovery; they are not uploaded as remote branches. Preserve commit ancestry so integrity tests work in a fresh main-only clone. Do not rewrite or delete local history merely to make the remote have one branch.

GitHub CLI is not available on PATH in the current environment. Install the [official CLI](https://cli.github.com/), then run `gh auth login --web` locally and complete authentication in your browser, following the [official login documentation](https://cli.github.com/manual/gh_auth_login). Never paste a password or token into chat. After the required publication approval, create the private repository and push only the approved commit to main; verify visibility and the remote branch list. No repository creation or push is performed by this organizational change.
