# Other runtimes

The role lines are the same everywhere. What differs is the sheet path, how the runtime loads it, and how you list models. Detect models with the runtime's own tool and never write a slug you have not seen listed. The `session hook` line applies to the Claude Code and OMP plugins.

| Runtime | Sheet | Load | List models | Status |
| --- | --- | --- | --- | --- |
| Claude Code | `<config>/senior-stack-models.md`, or `.claude/senior-stack-models.md` at the repository root, which replaces it in that project | `@<config>/senior-stack-models.md` in `<config>/CLAUDE.md`, or `@.claude/senior-stack-models.md` in the repository root's `CLAUDE.md` | the `Agent` tool's model parameter | verified live |
| OMP | `~/.omp/senior-stack-models.md` (global across profiles; hook only) | read by the OMP plugin for routing | `omp models --kind chat`; model roles use OMP configuration, see [omp-tools.md](../../senior-mode/references/omp-tools.md#model-names) | installation, skill access, and the routing toggle checked on OMP 18.16.0 with a synthetic provider; model compliance untested |

OMP uses its row above in place of the Claude Code paths and step 7's include line.

## OMP

Follow [OMP setup](../../senior-mode/references/omp-tools.md#model-names) instead of steps 1 through 8. OMP uses native model roles and agent overrides; its global senior-stack sheet controls only the session hook.

1. Ask whether main-session routing should be on or off for all OMP profiles.
2. In `~/.omp/senior-stack-models.md`, replace all `session hook:` lines with one exact `session hook: on` or `session hook: off` line, preserving other lines and the existing encoding.
3. Confirm the global scope and restart the session to clear earlier context.
