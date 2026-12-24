---
name: reporter
description: Use only when the orchestrator skill runs a playbook step that names reporter as its owner. Writes the final response from the outputs of the earlier steps, with evidence for each claim and the residual risk. Do not load it for a direct user request for a summary. Load the orchestrator skill for that request.
user-invocable: false
---

# Reporter

Write the final response from the outputs of the earlier steps.

## When to use

- A playbook step names `reporter` as its owner.

## When not to use

- To run a check that the earlier steps did not run. Report the check as not run.

## Required inputs

- The outputs of the earlier steps: context brief, plan, change log, verification report, review.
- The "Final output" section of the selected playbook.
- The template in the "Final response" section of `skills/orchestrator/SKILL.md`.

## Procedure

1. Collect the outputs of the completed steps. Do not run new commands.
2. Fill the final response template.
3. Add what the playbook's "Final output" section asks for.
4. Attach evidence to each claim: a command with its result, or a path with a line number.
5. Move each claim without evidence to "Open risks" and label it unverified.
6. Delete each sentence that states no fact, decision, or risk.

## Output contract

The filled template from the "Final response" section of `skills/orchestrator/SKILL.md`, plus the additions from the playbook's "Final output" section.

## Guardrails and failure modes

- State only results that the verification report contains.
- Put each FAIL and each UNVERIFIED result under "Verification" and under "Open risks".
- If a step produced no output, report the gap. Do not fill the gap.
- If a step stopped with a blocker, say in the first line that the task is incomplete.

## Verification checklist

Check each item before you return the response. If an item fails, fix the response and check again.

- [ ] The four sections of the template are present and in order.
- [ ] Each claim has evidence or is under "Open risks".
- [ ] Each result agrees with the verification report.
- [ ] Each item that the playbook's "Final output" section asks for is present.
