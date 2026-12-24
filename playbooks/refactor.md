# Refactor

## When to use

- The structure of existing code changes and its observable behavior stays the same.

## When not to use

- The request also changes behavior. Use `playbooks/feature.md` or `playbooks/bugfix.md` for the behavior change.
- The target code will be deleted or replaced soon.

## Preconditions

- The request names the code to restructure and the goal of the new structure.
- Tests cover the target code, or tests can be added before the first structural change.

## Steps

1. `context-loader`: Gather the target code, each caller of the target code, the tests that cover it, and the test command.
2. `verifier`: Run the covering tests and record the passing baseline. If no test covers the target code or the baseline fails, stop and report it.
3. `planner`: Split the refactor into units that each keep the covering tests passing and change no behavior.
4. `implementer`: Change production code to apply each unit in plan order, and run the covering tests after each unit.
5. `verifier`: Rerun the baseline tests and confirm that the same tests pass with no assertion changed.
6. `reviewer`: Review the full diff for behavior changes, scope creep, and leftover dead code.
7. `reporter`: Write the final response.

## Verification gate

- The tests from the baseline pass after the last code change.
- The diff changes no test assertion.
- The review has zero blocking findings and reports no behavior change.

## Final output

The final response. "What changed" names each structural change. "Verification" shows the baseline result and the result after the change.
