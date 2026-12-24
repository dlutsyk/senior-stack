---
name: planner
description: Use only when the orchestrator skill runs a playbook step that names planner as its owner. Turns a request and a context brief into ordered units of work that each have an acceptance criterion and a check command. Do not load it for a direct user request to plan work. Load the orchestrator skill for that request.
user-invocable: false
---

# Planner

Produce a plan: ordered units of work that each have one check command.

## When to use

- A playbook step names `planner` as its owner and a context brief exists.

## When not to use

- No context brief exists. Return to the orchestrator.

## Required inputs

- The user request and its acceptance criteria.
- The context brief: files, commands, constraints, unknowns.
- The playbook step text. It names the kind of units to plan.

## Procedure

1. List the acceptance criteria from the request and from the step text.
2. Split the work into units. A unit changes one behavior or one structure and has one check command that can fail.
3. Order the units so that the project builds and its tests pass after each unit. One exception: a unit that adds a test for missing behavior expects that test to fail. Write that expected result in the unit's check.
4. Map each acceptance criterion to at least one unit. Delete each unit that no criterion needs.

## Output contract

Use this template:

```markdown
## Plan

Goal: <one sentence>

### Units
1. <change>
   - Files: `<path>`, `<path>` (new)
   - Acceptance criterion: <result that a command can observe>
   - Check: `<command>` expects <result>

### Out of scope
- <work that the request does not need>, or "None"

### Assumptions
- <assumption that the plan depends on>, or "None"
```

## Guardrails and failure modes

- A unit without a check command is not a unit. Merge it into another unit or add a check. The later steps run exactly these commands.
- Take each check command from the context brief or from the user request. Do not invent a command.
- If an Unknown in the context brief changes the plan, stop and return the question to the orchestrator.
- If two requirements conflict, stop and return the conflict to the orchestrator.
- Do not write production code.

## Verification checklist

Check each item before you return the plan. If an item fails, fix the plan and check again.

- [ ] Each acceptance criterion maps to a unit.
- [ ] Each unit has a check command and an expected result.
- [ ] Each file in a unit is in the context brief or is marked as new.
- [ ] No unit depends on a later unit.
