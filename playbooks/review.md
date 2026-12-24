# Review

## When to use

- The user asks for a judgment of a change that already exists: a diff, a commit, a branch, or a pull request.

## When not to use

- The user wants the findings fixed. Finish this playbook first, then start a new task for the fixes.
- No change exists yet.

## Preconditions

- The request identifies the change: a commit range, a branch, a pull request, or a set of files.
- The change is readable from this environment.

## Steps

1. `orchestrator`: Resolve the change to one exact diff and record the command that prints it.
2. `context-loader`: Gather the diff, the code that calls or is called by the changed code, and the stated purpose of the change.
3. `verifier`: Run the project's tests that cover the changed code and record the results.
4. `reviewer`: Review the diff for correctness, scope creep, and missing tests, and label each finding blocking or non-blocking.
5. `reporter`: Write the final response with the findings and a verdict of approve or request changes.

## Verification gate

- Each finding cites a file, a line, and evidence.
- The response states one verdict.
- No file in the working tree changed.

## Final output

The final response. "What changed" says "No files changed", then lists the findings by severity and gives the verdict.
