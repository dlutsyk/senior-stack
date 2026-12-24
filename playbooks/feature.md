# Feature

## When to use

- The request adds behavior that does not exist yet.

## When not to use

- Existing behavior is wrong. Use `playbooks/bugfix.md`.
- The structure changes and the behavior stays the same. Use `playbooks/refactor.md`.
- The user wants an answer and no change. Use `playbooks/investigate.md`.

## Preconditions

- The request states the new behavior.
- The request gives at least one acceptance criterion that a command or a test can observe.

## Steps

1. `context-loader`: Gather the files, docs, and constraints that the feature touches, and the commands that build and test the project.
2. `planner`: Split the feature into units of work, each with an acceptance criterion and a check command.
3. `implementer`: Change production code and tests to complete each unit in plan order, and run the unit's check before the next unit starts.
4. `verifier`: Run the project's tests and each unit's check, and map each acceptance criterion to evidence.
5. `reviewer`: Review the full diff against the plan for correctness, scope creep, and missing tests.
6. `orchestrator`: If the review has blocking findings, append one more copy of steps 3 to 5 to the todo list and run that copy for those findings. If blocking findings remain after that copy, stop and report them to the user.
7. `reporter`: Write the final response.

## Verification gate

- Each acceptance criterion has a PASS result with evidence in the verification report.
- The project's test command passes after the last code change.
- The review has zero blocking findings.
- The diff contains only planned files and recorded deviations.

## Final output

The final response. "What changed" lists each unit of work with its files.
