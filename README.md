# senior-mode

A starter kit for a personal engineering agent: one orchestrator, five playbooks, and six worker skills. The design follows pstack.

## What the kit is

- Plain Markdown that an agent reads. Any harness that supports Agent Skills frontmatter can load it. The primary target is Claude Code.
- A fixed process. The orchestrator selects a playbook, the playbook lists steps, and each step names the skill that owns it.

## What the kit is not

- It is not a framework. It has no runtime, no dependency, and no database.
- It is not automation. Version 1 has no hooks, no MCP servers, and no background jobs.
- It does not depend on a model vendor.
- It does not improvise. If no playbook fits a request, the agent stops and asks you.

## Flow

```
request -> orchestrator -> one playbook -> todo list -> worker skills -> final response
```

1. You invoke `orchestrator`. It is the only user-invocable skill.
2. The orchestrator matches the request against its routing table and selects one playbook from `playbooks/`.
3. The orchestrator copies the playbook's steps verbatim into the todo list.
4. The orchestrator executes the steps in order. When a step names a worker skill, the orchestrator loads `skills/<name>/SKILL.md` at that step.
5. The orchestrator checks the playbook's verification gate. Then it replies with what changed, evidence, verification, and open risks.

| Playbook | Request |
| --- | --- |
| `feature.md` | Add new behavior |
| `bugfix.md` | Fix wrong behavior |
| `refactor.md` | Change structure, keep behavior |
| `review.md` | Judge an existing change |
| `investigate.md` | Answer a question, change nothing |

## Install

1. Put this folder in your repository or your home directory.
2. Register `skills/` with your harness. For Claude Code, link each folder under `skills/` into `.claude/skills/`.
3. Optional: register `agents/orchestrator.md` as an agent definition.

## The non-invocable skill rule

Each skill except `orchestrator` sets `user-invocable: false`.

A worker skill has no routing, no preconditions, and no verification gate. The playbook holds them. A worker skill that you start directly runs without them. Example: `implementer` with no plan before it and no `verifier` after it. One entry point keeps each task on a playbook.

Fallback: if your harness ignores `user-invocable`, link only `skills/orchestrator` into the folder that the harness scans. The worker skills stay in the kit folder, where the harness does not discover them. The orchestrator loads them by the explicit path `skills/<name>/SKILL.md`.

## Add a skill

1. Copy `templates/SKILL.template.md` to `skills/<name>/SKILL.md`.
2. Set `name` to the folder name.
3. Write a `description` that states the trigger condition. Keep `user-invocable: false`.
4. Fill each section. Write only what the agent gets wrong without it.
5. Add a step that names the skill as owner to at least one playbook. A skill that no playbook names never runs.
6. Run validation.
7. Run the skill on a real task. Add each correction to its guardrails.

The limit is six worker skills.

## Add a playbook

1. Copy an existing playbook to `playbooks/<name>.md` and rewrite each of its six sections.
2. Write each step on one line in the form ``N. `owner`: action``. The owner is a skill folder name or `orchestrator`.
3. Add a row to the routing table in `skills/orchestrator/SKILL.md`. Write a task signal that no other row matches.
4. Run validation.

The limit is five playbooks, so replace one.

## Remove a skill safely

1. Find each reference: `grep -rn "<name>" playbooks skills`.
2. In each playbook, delete the steps that the skill owns or give them to another owner.
3. Correct the step numbers and the verification gate lines that depend on the deleted steps.
4. Delete `skills/<name>/`.
5. Run validation. It fails if a step still names the removed skill.

Do not remove `orchestrator`.

## Validate

```
python3 scripts/validate.py
```

The script uses only the Python standard library. It checks frontmatter, the single entry point, skill references, routing coverage, and step owners. It prints PASS or FAIL for each check and exits with code 1 on failure. `--json` prints the report as JSON.

## License

MIT. See `LICENSE`.
