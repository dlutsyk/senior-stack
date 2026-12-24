# Agent instructions

This repository is a Markdown agent kit. `README.md` explains the design.

## Use the kit

- For a non-trivial engineering task, load `skills/orchestrator/SKILL.md` and follow it.
- Do not load a worker skill on your own. A worker skill runs only when a playbook step names it as owner.
- Do not run a workflow that no playbook lists. Stop and ask the user.

## Edit the kit

- Write each playbook step on one line under `## Steps` in the form ``N. `owner`: action``. The owner is a folder name under `skills/`.
- Reference a skill in a playbook only as a step owner or as `skills/<name>`.
- Add a routing row in `skills/orchestrator/SKILL.md` for each playbook.
- Set `user-invocable: false` in each skill except `orchestrator`.
- Set each skill's `name` to its folder name.
- Keep frontmatter as flat `key: value` pairs. Put quotes around a value that contains a colon and a space.
- Keep the kit at 5 playbooks and 6 worker skills or fewer.
- Do not add hooks, MCP servers, dependencies, or background automation.
- Run `python3 scripts/validate.py` after each change. If it prints FAIL, fix the reported lines and run it again. `python3 scripts/validate.py --help` lists the options and the exit codes.

## Write a skill

These rules come from the Agent Skills guides: https://agentskills.io/skill-creation/best-practices.md, https://agentskills.io/skill-creation/optimizing-descriptions.md, and https://agentskills.io/skill-creation/using-scripts.md.

Body:

- Write only what the agent gets wrong without the instruction. Delete the rest.
- Write a procedure that works for each task of the kind. Do not write the answer to one task.
- Give each output format as a template in a code block.
- Give one default tool or command. Name an alternative only with the condition that selects it.
- Put each correction from a real task in the skill's "Guardrails and failure modes" section.
- Give the reason for a rule when the agent must apply judgment. Give the exact command when the sequence must not vary.
- Keep each `SKILL.md` under 500 lines.
- After each change to a skill, run it on a real task and read what the agent did, not only the final output.

Description:

- Write the `description` as an instruction that says when to load the skill. Describe the user's intent, not the skill's internals.
- In the `orchestrator` description, name each kind of request that must load it, and include the requests that do not name a playbook.
- In a worker description, say that only a playbook step loads the skill and that a direct user request loads `orchestrator`.
- Keep the `description` at 1024 characters or fewer.
- After you change a `description`, test it with about 20 realistic user prompts. Half must load the skill. Half are near-misses that share its keywords and must not load it. Run each prompt 3 times.

Scripts:

- A script takes its input from flags, environment variables, or stdin. It never waits for a prompt.
- `--help` states the purpose, the flags, the exit codes, and one example.
- Each error message says what is wrong and what to change.
- A script prints data to stdout and diagnostics to stderr, and it offers a JSON output.
