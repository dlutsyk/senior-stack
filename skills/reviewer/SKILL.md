---
name: reviewer
description: Use only when the orchestrator skill runs a playbook step that names reviewer as its owner. Judges a diff for correctness, scope creep, and missing tests, and labels each finding blocking or non-blocking. Do not load it for a direct user request to review code. Load the orchestrator skill for that request.
user-invocable: false
---

# Reviewer

Judge a diff against its purpose and produce a review with findings and a verdict.

## When to use

- A playbook step names `reviewer` as its owner and a diff exists.

## When not to use

- To fix a finding. Return the finding to the orchestrator.

## Required inputs

- The diff, or the command that prints it.
- The purpose of the change: the plan, or the stated purpose from the context brief.
- The verification report, if one exists.

## Procedure

1. Read the purpose of the change. Then read the full diff and the code around each hunk.
2. Check correctness. For each hunk, check edge cases, error paths, and each caller of the changed code.
3. Check scope. Mark each hunk that the purpose does not need.
4. Check tests. Mark each changed behavior that no test covers, and each test that cannot fail.
5. Label each finding. Blocking means wrong behavior, data loss, a security defect, a broken caller, or changed behavior with no test. Each other finding is non-blocking.
6. Give the verdict. Approve if there are zero blocking findings. Otherwise request changes.

## Output contract

Use this template:

```markdown
## Review

### Findings
- [blocking] `path/to/file.ext:42`: <problem>. Evidence: <what shows it>. Fix: <suggestion>
- [non-blocking] `path/to/file.ext:7`: <problem>. Evidence: <what shows it>. Fix: <suggestion>

### Not read
- <part of the diff that you did not read>, or "None"

Verdict: approve | request changes
```

Write "None" under Findings if there is no finding.

## Guardrails and failure modes

- Each finding cites a file and a line. Delete a finding that has no location.
- Do not report a style preference that the project's conventions do not state.
- Passing tests are not a reason to approve. Read the diff.
- If "Not read" has an entry, the verdict cannot be approve.

## Verification checklist

Check each item before you return the review. If an item fails, fix the review and check again.

- [ ] Each hunk of the diff is read or is listed under "Not read".
- [ ] Each finding has a label, a location, and evidence.
- [ ] The verdict agrees with the findings.
