---
name: bitbucket
description: Work with Bitbucket Cloud pull requests from the command line. Reads PR details, diffs, comments, CI statuses and merge checks (conflicts, approvals, builds). Posts comments and thread replies, resolves threads, approves or requests changes, and creates or updates PRs. Use for any Bitbucket Cloud pull request task.
disable-model-invocation: true
---
# Bitbucket Cloud

## Key constraints

1. **All Bitbucket Cloud REST calls** go through `node scripts/bitbucket.mjs <command>` (path relative to this skill's directory; prefix it when your cwd is elsewhere).
2. **Network:** sandboxed shells often block **api.bitbucket.org** (`fetch failed` / CONNECT 403); run the script with full network access.
3. **No MCP** — `fetch` + HTTP Basic (username + app password).
4. **Credentials:** set `BITBUCKET_*` in the environment, or in a gitignored `.env` file in the cwd or a parent directory (the nearest file that defines `BITBUCKET_USERNAME` wins). Check `.gitignore` before writing to it.
5. **Bitbucket Cloud only** (**api.bitbucket.org**). Server/Data Center hosts differ; see `references/bitbucket-server.md`.
6. **Write scope is narrow:** `create-pr` creates a PR; `add-comment` posts a general PR comment; `update-pr` refreshes title/description; `request-changes` sets or (`--undo`) withdraws "Changes requested"; `approve` sets or (`--undo`) withdraws an approval; `resolve-comment` resolves or (`--undo`) reopens a top-level comment thread. Merge and decline stay out of scope unless explicitly extended.
7. **Git hooks are not optional:** `create-pr` only opens the PR on the remote; it does **not** run local git hooks. Every commit on the PR branch must be made locally with the repo's hooks enabled (Husky, lefthook, pre-commit, …). **Never** bypass them (`git commit -n`, `--no-verify`, `HUSKY=0`, deleting hook files) to unblock a commit or push. If hooks fail, fix the reported lint/format/commit-message issues.
8. **Credentials preflight — before the first call of a session:** confirm `BITBUCKET_USERNAME` and `BITBUCKET_APP_PASSWORD` are set in the environment or in a reachable `.env` file (check names only, never print values), for example by running `whoami`. If it fails, stop: say exactly what is missing (no `.env` found from this cwd, or variable unset) and ask the user; never report a PR or comment as created without the script's own success output.

## Auth

| Variable | Required | Purpose |
|----------|----------|---------|
| `BITBUCKET_USERNAME` | Yes | Bitbucket username |
| `BITBUCKET_APP_PASSWORD` | Yes | App password (see scope rows below) |
| `BITBUCKET_WORKSPACE` | No* | Default workspace for numeric PR id, one-arg `create-pr`, or zero-arg `list-prs` |
| `BITBUCKET_REPO_SLUG` | No* | Default repo slug for numeric PR id, one-arg `create-pr`, or zero-arg `list-prs` |

\*If unset, pass the three-arg form and derive workspace/slug from `git remote get-url origin` (`bitbucket.org[:/]<workspace>/<repo_slug>.git`).

**App password scopes**

| Workflow | Include |
|----------|---------|
| `whoami`, `get-pr`, `list-prs`, `list-effective-default-reviewers`, `pr-diff`, `pr-diffstat`, `get-statuses`, `get-mergeability`, `list-comments` | **Pull requests — Read**, **Repositories — Read** |
| `create-pr` (with or without `--with-effective-default-reviewers`), `update-pr`, `add-comment`, `request-changes`, `approve`, `resolve-comment` | Above plus **Pull requests — Write** |

Create app passwords: [Bitbucket — App passwords](https://bitbucket.org/account/settings/app-passwords/)

## Decision tree

```
User wants...
├── Verify login     → bitbucket.mjs whoami
├── Parse PR URL     → bitbucket.mjs parse-pr-url '<url>'
├── PR summary       → bitbucket.mjs get-pr <url|args>
├── List open PRs    → bitbucket.mjs list-prs (optional: workspace repo_slug)
├── Changed files    → bitbucket.mjs pr-diffstat <url|args>
├── CI status        → bitbucket.mjs get-statuses <url|args> (last line `Overall: FAILED|INPROGRESS|SUCCESSFUL|NONE`; `NONE` means no CI reported, not a pass)
├── Merge readiness  → bitbucket.mjs get-mergeability <url|args> (git conflicts, approvals, builds, tasks, branch rules; last line `Overall: BLOCKED|PENDING|CLEAR`; `CONFLICT` rows name the files; `PENDING` means Bitbucket has not finished computing, so ask again)
├── Full unified diff→ bitbucket.mjs pr-diff <url|args> [--out path]
├── PR comments      → bitbucket.mjs list-comments <url|args>
├── Post PR comment  → bitbucket.mjs add-comment <url|args> --file <comment>.md (or --message '…'; needs Write). For review comments, build the file from **`references/pr-review-comment.template.md`** (include only sections with content).
├── Request changes  → bitbucket.mjs request-changes <url|args> (withdraw: --undo; needs Write). `get-pr` prints `Changes requested by:`.
├── Approve          → bitbucket.mjs approve <url|args> (withdraw: --undo; needs Write). `get-pr` prints `Approved by:`.
├── Inline comment   → bitbucket.mjs add-comment <url|args> --message '…' --inline path:line (or `--file path.md --inline path:line:from`). Body uses Conventional Comments Markdown; see **Inline comments** and **`references/conventional-comments.md`**.
├── Reply in thread  → bitbucket.mjs add-comment <url|args> --file path.md --parent <comment_id> (ids from `list-comments --full`; needs Write).
├── Resolve thread   → bitbucket.mjs resolve-comment <url|args> --id <comment_id> (reopen: --undo; top-level comments only — a reply id returns 403; needs Write).
├── Default reviewers (inspect) → bitbucket.mjs list-effective-default-reviewers (optional: workspace repo_slug)
├── Create PR        → STOP: ask reviewers Y/N → **Create PR** checklist → create-pr (needs Write). See **PR body format**.
├── Update PR        → bitbucket.mjs update-pr <url|args> --title '…' --description-file path.md (needs Write). See **PR body format**.
└── Code review      → **Structured PR review** below
```

## Arguments

Commands that take a PR (`get-pr`, `pr-diff`, …) accept **one** of:

- Full PR URL: `https://bitbucket.org/workspace/repo_slug/pull-requests/123`
- Numeric id only: `123` (requires `BITBUCKET_WORKSPACE` and `BITBUCKET_REPO_SLUG`)
- Three tokens: `workspace repo_slug 123`

## Create PR

0. **Write-scope preflight:** the app password must include **Pull requests — Write**. If `create-pr` returns HTTP 403 for missing privilege scopes, do not claim the PR was created — print the script's manual "new pull request" URL and the exact title, and tell the user to add Write scope (or open the URL manually). Do not invent a second create path.
1. **Commits passed hooks:** all commits on the PR branch were created with the repo's git hooks enabled. See Key constraint 7.
2. **Source branch (pushed):** follow the repo's branch naming convention (project docs/rules, recent branch names in `git branch -r`). Do not invent a name the convention doesn't allow without the user's agreement.
3. **Title only by default:** follow the repo's PR title convention (project docs/rules, recent PR titles from `list-prs`). Include a ticket key only if the user gave one; **never** invent or copy a placeholder (`ABC-000`, `ABC-XXX`). **Do not** pass `--description` / `--description-file` unless the user explicitly asked for a PR **description**; narrative they asked for in a **comment** → `add-comment`.
4. **Destination:** always pass `--dest` explicitly (the script defaults to `main`). Take it from the user, the repo's documented integration branch, or `git symbolic-ref refs/remotes/origin/HEAD`; if those disagree, ask.
5. **Reviewers — STOP and ask** before calling `create-pr` (unless the user already answered in this turn):
   - **No** → `create-pr` **without** `--with-effective-default-reviewers` (request body has no `reviewers` field). Bitbucket may still apply some defaults depending on workspace settings.
   - **Yes** → run `list-effective-default-reviewers` (same repo as the PR) so the user sees who Bitbucket treats as effective defaults (repository + project), then `create-pr` **with** `--with-effective-default-reviewers` (the authenticated user is excluded).

**`create-pr`** accepts:

- `workspace repo_slug source_branch` plus optional `--dest branch`, `--title text`, **`--description-file path.md`** (preferred for any multi-line body) **or** `--description text` (single-line only; see **PR body format**), `--draft`, `--with-effective-default-reviewers` (shell-quote values with spaces).
- Or **`source_branch` only** when `BITBUCKET_WORKSPACE` and `BITBUCKET_REPO_SLUG` are set.

**`update-pr`** accepts:

- `<pr_url|pr_id|workspace repo_slug pr_id>` plus at least one of `--title text`, `--description text`, **`--description-file path.md`** (preferred for any multi-line body).
- Use to fix a PR's title or rewrite its description after the fact (`PUT /pullrequests/{id}`).

**`list-effective-default-reviewers`** accepts:

- **No arguments** when `BITBUCKET_WORKSPACE` and `BITBUCKET_REPO_SLUG` are set.
- Or **`workspace repo_slug`**.

**`list-prs`** accepts:

- **No arguments** when `BITBUCKET_WORKSPACE` and `BITBUCKET_REPO_SLUG` are set — lists open PRs in that repo.
- Or **`workspace repo_slug`** to list open PRs in an explicit repository.
- Bitbucket reports a draft as `state: OPEN`, so the list includes drafts; each is marked `[DRAFT]`. `get-pr` prints `Draft: true|false`.

## Commands

Run from a directory where the credentials resolve (see Key constraints). `scripts/bitbucket.mjs` is relative to this skill's directory:

```bash
node scripts/bitbucket.mjs whoami
node scripts/bitbucket.mjs parse-pr-url 'https://bitbucket.org/acme/store/pull-requests/42'
node scripts/bitbucket.mjs get-pr 'https://bitbucket.org/acme/store/pull-requests/42'
node scripts/bitbucket.mjs list-prs
node scripts/bitbucket.mjs list-prs acme store
node scripts/bitbucket.mjs pr-diffstat acme store 42
node scripts/bitbucket.mjs get-statuses 'https://bitbucket.org/acme/store/pull-requests/42'
node scripts/bitbucket.mjs get-mergeability 'https://bitbucket.org/acme/store/pull-requests/42'
node scripts/bitbucket.mjs pr-diff 'https://bitbucket.org/acme/store/pull-requests/42' --out /tmp/pr-42.diff
node scripts/bitbucket.mjs list-comments acme store 42
node scripts/bitbucket.mjs add-comment 'https://bitbucket.org/acme/store/pull-requests/42' --file <review-file>.md
node scripts/bitbucket.mjs add-comment 42 --message '**issue (blocking):** hex literal - use a token.' --inline '<file_path>:47'
node scripts/bitbucket.mjs add-comment 42 --message '**question:** should this still exist?' --inline '<file_path>:47:from'
node scripts/bitbucket.mjs list-effective-default-reviewers
node scripts/bitbucket.mjs list-effective-default-reviewers acme store
node scripts/bitbucket.mjs create-pr acme store feature/ABC-123-short-slug --dest <integration-branch> --title '<title per repo convention>'
node scripts/bitbucket.mjs update-pr 'https://bitbucket.org/acme/store/pull-requests/42' --description-file <body-file>.md
node scripts/bitbucket.mjs update-pr 42 --title '<revised title>'
```

## Inline comments (Conventional Comments)

Bitbucket Cloud has **no native Conventional Comments type** — PR comments are [Markdown](https://support.atlassian.com/bitbucket-cloud/docs/markup-comments/) (the **content.raw** field).

Before writing an inline `--message`, read **`references/conventional-comments.md`** (shape `**label (decoration):** body`, labels, examples).

### Anchoring `--inline`

| Spec | Bitbucket side |
|------|----------------|
| `path:line` or `path:to=N` | Destination (`to`) — default for added/changed lines |
| `path:line:from` or `path:from=N` | Source (`from`) — deletions / pre-change lines |

**Before posting**, compute the line from the PR unified diff (the `pr-diff` scratch file), not from local `HEAD` unless that commit matches the PR tip:

1. Find the file hunk `@@ -oldStart,oldCount +newStart,newCount @@`.
2. For a `to` anchor: start at `newStart`; count only context lines and `+` lines (skip `-` lines).
3. Anchor on the **changed line that carries the concern**, not a blank line, import, or nearby unrelated statement.
4. Prefer the tightest symbol so the comment lands on the right row in the Bitbucket diff UI.

## PR body format

**Default:** empty description. `create-pr` with `--title` and `--dest` only.

**Only when the user explicitly asked for a PR description** — not a comment — use `--description-file path.md`, following the repo's PR template if it has one. **Never** auto-fill with a ticket URL, summary, or changelog prose.

Multi-line bodies need real newlines: **`--description-file`** reads raw bytes; **`--description "…"`** collapses newlines in the shell.

**Title** is single-line, no Markdown.

**Plain ASCII punctuation** in PR bodies — `-` not em-dash/en-dash.

`pr-diff` prints `PATH:` — use that file for review. `create-pr` prints the PR URL on success.

`list-effective-default-reviewers` prints display name, optional `@username`, uuid, and `reviewer_type` (`project` or `repository`) per [effective default reviewers](https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/#api-repositories-workspace-repo-slug-effective-default-reviewers-get).

## Structured PR review (Bitbucket Cloud)

For a **remote** PR (URL or `workspace` / `repo_slug` / id), not local `git diff` unless that branch is checked out.

1. Use the project's code-review skill or rubric if one exists; it is authoritative for substance and in-chat output format. Otherwise review for correctness, security, maintainability and tests, most severe first.
2. Fetch: run at least `get-pr`, `pr-diffstat`, and `pr-diff '<args>' --out /tmp/bb-pr-review.diff` (optional: `list-comments`). Read the diff from the file; do not paste multi-megabyte diffs into chat. Large PRs: sample or summarize by directory only if needed, and state the limitation.
3. Review lines changed in the diff (and minimal surrounding context). Map findings to paths as shown in the diff. Do not assume repository state beyond the diff unless you read matching files locally and the user asked for a cross-check.
4. **Posted PR comment** (only when the user asks): use the `##` sections of **`references/pr-review-comment.template.md`**, in its order, and omit empty ones (no filler, no "None."). End **## Verdict** with **Ready to merge** / **Ready with fixes** / **Not ready** plus a short rationale. Write the body to a temp `.md`, then `add-comment --file` (needs **Pull requests — Write**).
5. Same review **against a local branch**: check out the branch and review `git diff` instead of this section.

## API reference

[Bitbucket Cloud REST — pull requests](https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/)

## Anti-patterns

- Use the `bitbucket.mjs` commands, not ad-hoc `fetch`/`curl`/scripts, for create, update, list, default reviewers and comments: they share auth, paging, the manual-URL fallback on 403, and real newlines in bodies (`jq --arg body "$VAR"` collapses them into one paragraph).
- Keep workspace, repo and credentials out of this skill's markdown; keep `BITBUCKET_*` in the environment or the `.env` file.
- Post PR comments only when the user asks. Use labels from `references/conventional-comments.md`; derive `--inline` lines from the PR diff hunk, not from memory or local HEAD.
- Run `approve` / `request-changes` only on the user's explicit request; merge and decline are not supported.
- Pass `--description` / `--description-file` to `create-pr` only when the user asked for a PR description.
- **Do not** bypass git hooks when committing or pushing before `create-pr`. Fix the failures instead.
