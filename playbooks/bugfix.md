# Bugfix

## When to use

- Existing behavior differs from the intended behavior: an error, a crash, wrong output, a failing test, a regression.

## When not to use

- The behavior never existed. Use `playbooks/feature.md`.
- The user wants the cause and no fix. Use `playbooks/investigate.md`.

## Preconditions

- The report states the observed behavior and the expected behavior.
- The report gives a way to trigger the failure, or enough data to find one: error text, input, or version.

## Steps

1. `context-loader`: Gather the failing code path, the error output, the recent changes to the affected files, and the test command.
2. `verifier`: Reproduce the failure and record the command and its failing output. If the failure does not reproduce, stop and report what you tried.
3. `orchestrator`: Trace the failure back to the first line where the state is wrong, and state the root cause with file and line. If the evidence does not show the cause, stop and report what is known.
4. `planner`: Plan the fix as the smallest unit that removes the root cause, plus a regression test that fails before the fix.
5. `implementer`: Add the regression test and confirm that it fails, then change production code to remove the root cause.
6. `verifier`: Rerun the reproduction and the project's test command, and confirm that the regression test passes.
7. `reporter`: Write the final response.

## Verification gate

- The reproduction command no longer shows the failure.
- The regression test failed before the fix and passes after the fix.
- The project's test command passes after the last code change.
- The fix removes the stated root cause. The fix does not hide the symptom.

## Final output

The final response. "What changed" states the root cause with file and line, the fix, and the regression test.
