---
name: verifier
description: Use only when the orchestrator skill runs a playbook step that names verifier as its owner. Tests a claim with a command, such as a reproduction, a test baseline, or acceptance criteria mapped to evidence. Do not load it for a direct user request to run or check tests. Load the orchestrator skill for that request.
user-invocable: false
---

# Verifier

Test each claim with a command and produce a verification report that states only what the output shows.

## When to use

- A playbook step names `verifier` as its owner.

## When not to use

- To fix a failure. Record the failure and return it.

## Required inputs

- The claims to verify, from the playbook step text, the plan, or the change log.
- The commands from the context brief and from the user request.

## Procedure

1. Write each claim as a statement that a command can prove false.
2. Run the command for each claim. Record the command, the exit code, and the output line that decides the result.
3. Mark each claim PASS, FAIL, or UNVERIFIED. UNVERIFIED means that no check ran. Give the reason.
4. Set the overall result to PASS only if each claim is PASS.

## Output contract

Use this template:

```markdown
## Verification report

| Claim | Command | Exit code | Result | Evidence |
| --- | --- | --- | --- | --- |
| <statement that can be false> | `<command>` | <code> | PASS, FAIL, or UNVERIFIED | <output line that decides the result> |

Overall: PASS | FAIL
```

## Guardrails and failure modes

- Accept only evidence from a command that ran in this task. An earlier report, a successful build, or an expectation is not evidence.
- A step that expects a failure, such as a reproduction, has the result PASS when the failure occurs.
- Read the full output and the exit code. A truncated output can hide the failing line.
- A check that cannot fail proves nothing. Confirm that a passing check runs the changed code.
- If a command is missing or does not run, mark the claim UNVERIFIED. Do not replace it with a weaker check.
- If a test passes on one run and fails on another, record both runs and mark the claim FAIL.

## Verification checklist

Check each item before you return the report. If an item fails, run the missing command and check again.

- [ ] Each claim has a result and evidence.
- [ ] Each command ran after the last file change.
- [ ] No claim is PASS without an output line that shows it.
