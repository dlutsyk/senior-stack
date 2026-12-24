---
name: skill-name
description: Use only when the orchestrator skill runs a playbook step that names skill-name as its owner. <What the skill produces, in the words of a user request.> Do not load it for a direct user request. Load the orchestrator skill for that request.
user-invocable: false
---

# Skill name

<One sentence that names the output of this skill.>

## When to use

- A playbook step names `skill-name` as its owner.

## When not to use

- <Condition, and what to do in that case.>

## Required inputs

- <Input, and the step or file that supplies it.>

## Procedure

1. <One imperative action. Name one default tool or command, not a list of options.>
2. <One imperative action.>

## Output contract

Use this template:

```markdown
## <Output name>

### <Part>
- <content>, or "None"
```

## Guardrails and failure modes

- <A mistake that the agent made on a real task, and the correction. Add one line each time you correct the agent.>
- <A condition in which the skill must stop, and what it returns to the orchestrator.>

## Verification checklist

Check each item before you return the output. If an item fails, fix the output and check again.

- [ ] <Check that proves the output is complete.>
- [ ] <Check that proves the skill stayed in scope.>
