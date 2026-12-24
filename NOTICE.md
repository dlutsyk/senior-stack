# NOTICE

senior-stack is a fork of MIT-licensed work, adapted to the personal needs of its maintainer. The upstream copyright notices and license terms are preserved.

## Sources

| Included work | Source | Copyright | License file |
| --- | --- | --- | --- |
| The plugin tree that this fork started from | [michael-denyer/pstack-claude](https://github.com/michael-denyer/pstack-claude/tree/v1.0.2/plugins/pstack), tag v1.0.2, commit 8c88441, folder `plugins/pstack` | Port modifications (c) 2026 Michael Denyer | [LICENSE](LICENSE) |
| The mode skill, its playbooks and scripts, the principle skills, the other pstack-derived skills, and the `comment-sicko` agent | [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack) | (c) 2026 Lauren Tan | [LICENSE](LICENSE) |
| `deslop`, `make-pr-easy-to-review`, `fix-ci`, `fix-merge-conflicts`, `get-pr-comments`, `what-did-i-get-done` | [cursor/plugins/cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) | (c) 2026 Cursor | [LICENSE-cursor-team-kit](LICENSE-cursor-team-kit) |
| `thermos`, `thermo-nuclear-review`, `thermo-nuclear-code-quality-review`, and the two `thermo-nuclear-*-subagent` agents | [cursor/plugins/thermos](https://github.com/cursor/plugins/tree/main/thermos) | (c) 2026 Cursor | [LICENSE-thermos](LICENSE-thermos) |
| `code-smells`, `grasp`, `solid`, `design-patterns`, `refactoring-techniques`, `code-reviewing`, `nodejs-performance-expert`, `grilling`, `grill-me`, and `rules/` | [dlutsyk/skills](https://github.com/dlutsyk/skills), commit 4897ee6 | Its `plugin.json` names the author dlutsyk | MIT, as its `plugin.json` states |

The port keeps a record for each file that it took from the Cursor repositories: [NOTICE.md at v1.0.2](https://github.com/michael-denyer/pstack-claude/blob/v1.0.2/NOTICE.md).

## Changes in this fork

Fork modifications are (c) 2026 Dmytro Lutsyk under the same [MIT license](LICENSE).

- Renamed the plugin to `senior-stack`, and `poteto-mode`, `poteto-agent`, `poteto-help`, and `setup-pstack` to `senior-mode`, `senior-agent`, `senior-help`, and `setup-senior-stack`.
- Removed the adapters for every runtime except Claude Code and omp, with their hooks and tool mappings.
- Removed the skills `bro`, `ketchup`, `ketchup-video`, `in-your-own-words`, `sharpen`, `reframe`, `statechart`, `create-formal-verification-skill`, and `maintain-formal-verification-skill`.
- Removed the playbooks `autonomous-run`, `autopilot-full`, `autopilot-stack`, `session-pickup`, `pause-safely`, and `worktree-cleanup`, with `resume.mjs` and `worktree-audit.mjs`.
- Removed the Orca and Claude Code cloud-session guidance. Renamed the Bugbot triage reference to `review-bot-triage.md`.
- Reduced `hooks/session-start.sh`, `models.json`, and `skills/reflect/scripts/find-transcript.mjs` to Claude Code and omp.
- Added the skills and rules from dlutsyk/skills, a review playbook, and references to those skills in the refactoring and perf-issue playbooks.
- Added `scripts/check.mjs`.
- Set `disable-model-invocation: true` on every skill, as the Cursor original does. The mode and the session hook read skills by path.

The git history of this repository shows each change against the imported tree.
