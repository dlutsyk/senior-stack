---
description: 'When to refactor, how to do it safely, and how to keep it apart from behaviour changes.'
alwaysApply: true
---

# Refactoring discipline

Refactoring changes structure and never changes observable behaviour. A change that alters behaviour is a feature or a fix, even when it also tidies code.

## When

- **Rule of three.** First time: write it. Second time: wince and duplicate. Third time: refactor.
- **Before adding a feature.** If the existing shape makes the feature awkward, reshape first, then add.
- **While fixing a bug.** Clean the code around the bug until the cause is obvious.
- **During review.** Last cheap moment before the code becomes someone else's problem.

Do not refactor code you are not otherwise touching, code with no tests and no way to add them, or code that is about to be deleted.

## How

1. **Safety net first.** Tests cover the code and pass. No tests: write characterization tests that pin current behaviour before changing anything.
2. **One small step at a time.** Each step is one named technique (see the `refactoring-techniques` skill) and leaves the program working.
3. **Run tests after every step.** Red means undo the step, not debug forward.
4. **Never mix.** Structure changes and behaviour changes go in separate commits. No new functionality during a refactoring step.
5. **Stop when the pain is gone.** The goal is the change you came to make, not a perfect design.

## Checks

- Code is cleaner after than before. If not, revert.
- All existing tests pass unchanged. A test that had to change was either testing internals (fix the test's design) or you changed behaviour (it was not a refactoring).
- No new public surface appeared that nobody calls.

## Technical debt

When you knowingly take a shortcut, say so: name the shortcut, the cost it adds to future changes, and the condition under which it must be paid back. Unnamed debt is how it compounds. Typical sources to watch for: deadline pressure, missing tests, tightly coupled units that cannot change independently, long-lived branches, postponed cleanup.
