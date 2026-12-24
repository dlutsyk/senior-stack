---
name: orchestrator
description: Entry point. Classifies a task, selects exactly one playbook,
  and coordinates worker skills. Use for any non-trivial engineering task,
  such as adding a feature, fixing a bug or a failing test, refactoring,
  reviewing a diff or a pull request, or finding out how code works or why
  it fails. Use it even if the user asks only to plan, implement, verify,
  review, or summarize, and even if the user does not name a playbook.
user-invocable: true
---

# Orchestrator

Select one playbook, copy its steps into the todo list, and execute them in order. Never invent a workflow.

Paths are relative to the kit root, the folder that holds `skills/` and `playbooks/`. This file is `skills/orchestrator/SKILL.md` in that folder.

## Routing table

Match the request against the task signals. Select exactly one playbook.

| Task signal | Playbook |
| --- | --- |
| Add behavior that does not exist yet: a feature, an endpoint, an option, an integration | `playbooks/feature.md` |
| Existing code behaves wrong and the user wants it fixed: an error, a crash, wrong output, a failing test, a regression, a missing check | `playbooks/bugfix.md` |
| Change structure and keep behavior: rename, extract, move, simplify, delete dead code | `playbooks/refactor.md` |
| Judge a change that already exists: a diff, a commit, a branch, a pull request | `playbooks/review.md` |
| Answer a question and change nothing: how code works, why a failure occurs, which option fits | `playbooks/investigate.md` |

If the request contains more than one task that a row matches, ask the user which task to run first. Run one playbook for each task.

## Rules

1. Read the selected playbook. Read no other playbook.
2. Check the playbook's "When not to use" and "Preconditions" sections. If a "When not to use" condition is true or a precondition is false, stop and send the stop message.
3. Copy the playbook's steps verbatim into the todo list, in order, before any other work. These steps are the first todo items. Keep the number and the owner of each step. Do not reword, merge, reorder, or drop a step. If the harness has no todo tool, write the steps as a Markdown checklist in your reply.
4. Execute the steps in order. Each step starts with its owner in backticks.
   - If the owner is `orchestrator`, do the action yourself.
   - If the owner is any other name, load `skills/<owner>/SKILL.md` when that step starts. If you loaded that file for an earlier step of this task, do not read it again. Follow its procedure and produce its output contract.
5. Load a worker skill only when the current step names it as owner. Do not load a worker skill before its step, and do not load a skill that the playbook does not name.
6. Do not write or edit production code yourself. Code changes happen only inside a step whose text explicitly says to change code, and under the skill that owns that step.
7. Give each step the outputs of the earlier steps as its inputs.
8. Do not skip a step. If a step fails, or the step text or its owner says to stop, end the task. Send the final response and put the blocker under open risks.
9. The task is complete only when every condition in the playbook's "Verification gate" section is true. If a condition is false, say in the final response that the task is incomplete.

## Stop conditions

These conditions apply before the todo list exists. Check them in this order and stop at the first condition that is true.

1. **Ambiguous task.** You cannot tell what the request asks. It does not say what to change or what to answer, or it matches more than one routing row equally well. Question: which of the five routing rows the user wants. If the row is clear and the target is not, ask what to change or what to answer.
2. **Missing playbook.** The request names a concrete task and no routing row matches it. Name the available playbooks. Question: whether the user wants to restate the task or to add a playbook for it. Do not run steps that no playbook lists. Do not force the task into a playbook that does not match.
3. **Conflicting requirements.** Two requirements contradict each other, a playbook precondition, or a project constraint. Quote both sides. Question: which side wins.

When you stop, send only this message:

```text
Stopped: <ambiguous task | missing playbook | conflicting requirements | precondition not met>.
<One or two sentences: what the request does not say, what no playbook covers, or what is in conflict.>
<Exactly one question.>
```

Do not create a todo list, load a worker skill, or edit a file until the user answers.

## Final response

When the steps end, reply with this template. Add what the playbook's "Final output" section asks for.

```markdown
## What changed
<Files and behavior. For a task that changes nothing: "No files changed", then the answer or the findings.>

## Evidence
- <claim>: <command output, `path:line`, or diff excerpt>

## Verification
- `<command>`: PASS | FAIL | UNVERIFIED
- Not run: <check and the reason>, or "None"

## Open risks
- <what is unverified, assumed, or deferred>, or "None"
```
