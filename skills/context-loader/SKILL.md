---
name: context-loader
description: Use only when the orchestrator skill runs a playbook step that names context-loader as its owner. Gathers the files, docs, commands, and constraints that a task needs before planning, review, or analysis starts. Do not load it for a direct user request. Load the orchestrator skill for that request.
user-invocable: false
---

# Context loader

Produce a context brief: the smallest set of files, commands, and constraints that the next step needs.

## When to use

- A playbook step names `context-loader` as its owner.

## When not to use

- A context brief for this task exists and no file changed since. Reuse the brief.

## Required inputs

- The user request.
- The playbook step text. It names what to gather.

## Procedure

1. Write the questions that the next step must answer. Example: "Which command runs the tests?" These questions are the stop rule.
2. Search for the symbols, paths, and error strings from the request. Open only the files that the search returns.
3. Follow each file one level out: its callers, its tests, and the config that it reads.
4. Take each command that the step text asks for from the project's own files: `AGENTS.md`, `README.md`, the package manifest, the CI config.
5. Stop when each question has an answer. Put each question without an answer under Unknowns.

## Output contract

Use this template:

```markdown
## Context brief

### Files
- `path/to/file.ext:10-42`: <why the next step needs it>

### Commands
- <Test | Build | Lint>: `<command>` (source: `<file>`)

### Constraints
- <constraint> (source: `<file>`), or "None"

### Unknowns
- <question with no answer>, or "None"
```

## Guardrails and failure modes

- A command that no project file states is an Unknown. A guessed test command gives false results in every later step.
- Cite the path and the line range. Do not paste file bodies. Every later step reads the brief, so its size costs context at each step.
- More than 20 files means that the task is too broad. Return that finding to the orchestrator instead of a brief.
- If a file that the request names does not exist, report it. Do not substitute a similar file.

## Verification checklist

Check each item before you return the brief. If an item fails, fix the brief and check again.

- [ ] You opened each listed file during this task.
- [ ] Each command and each constraint cites a source file.
- [ ] Each question from step 1 has an answer or is under Unknowns.
