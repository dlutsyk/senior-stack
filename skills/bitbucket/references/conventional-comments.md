# Conventional Comments — Bitbucket Markdown

Vocabulary adapted from [Conventional Comments](https://conventionalcomments.org/). Bitbucket Cloud renders PR comments as Markdown (`content.raw`); bold the label so it reads like the site’s label emphasis.

## Shape

```text
**label:** short body
**label (decoration):** short body
```

Decorations are optional and go in parentheses after the label (for example `(blocking)`, `(non-blocking)`, `(if-minor)`).

## Labels

| Label | Meaning |
|-------|---------|
| `praise` | Highlight something positive |
| `nitpick` | Trivial preference; author may ignore |
| `suggestion` | Proposed improvement; author may decline |
| `issue` | Problem; pair with `(blocking)` when merge should wait |
| `question` | Ask for clarification or validation |
| `thought` | Idea that needs discussion |
| `chore` | Process / housekeeping follow-up |
| `todo` | Work outside this PR |

## Bitbucket inline examples

```markdown
**question:** If only one of the two price fields is present, the guest and member prices mix. Please validate, or require both before overriding.

**issue (blocking):** `typeof === 'number'` accepts `0`, and the feed can emit `0` when a value is missing. Guard with `> 0` before showing it.

**suggestion:** Add unit coverage for the override, for partial fields, and for zero values.

**nitpick:** Prefer `??` over nested ternaries here.
```

## Posting rules

- English unless the user asks otherwise.
- One concern per inline comment.
- Laconic body; keep non-label text plain Markdown (Bitbucket strips arbitrary HTML).
