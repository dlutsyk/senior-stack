---
name: code-reviewing
description: Use when asked to review a diff, commit, branch, pull request or merge request, to check a change before merging, or to give feedback on someone's code in any language. Step-by-step review procedure - understand the change, judge design, correctness, complexity, tests, naming, comments, style and documentation in that order - with severity-labelled findings and a clear approve or request-changes verdict. Uses the grasp, solid, code-smells, design-patterns and refactoring-techniques skills at the steps where they apply.
disable-model-invocation: true
---

# Code review process

A fixed order for reviewing a change, from the questions that can invalidate everything to the ones that only polish. Language-agnostic.

## The standard

**Approve a change when it clearly improves the overall health of the codebase, even if it is not perfect.** There is no perfect code, only better code. Block a change only when it makes the codebase worse, is incorrect, or should not be made at all.

Consequences:

- Do not hold a change for polish. Mark polish as optional and approve.
- Do not approve a change that degrades code health because it is urgent, small or already written. The exception is a real emergency fix, followed by cleanup.
- Facts and data outweigh opinion. A style guide outweighs personal style. Where the style guide is silent, the existing code's convention wins. Where several designs are equally valid, the author's choice stands.
- Review the code, never the person.

## Procedure

Work through the steps in order. Stop early when a step fails hard: there is no point checking names in a change that should not exist.

### Step 0. Scope

Establish what is under review: the exact diff (base and head), and which files are human-written. Skim generated files, lock files and vendored code; read everything else. If you review only part of the change, say which part in the output.

### Step 1. Understand the change

Read the description, linked task and commit messages before the code.

- What problem does this solve, and for whom?
- Does the description say *what* changed and *why*?
- **Should this change happen at all?** If not, say so now, courteously, with an alternative. Do not continue to line comments.
- Is it one change? A diff that mixes a feature, a refactoring and a reformat cannot be reviewed safely: ask for a split. Too large to see the main part: ask for a split or for a reading order.

Output of this step: one or two sentences restating the change in your own words. If you cannot write them, the review is not ready to start: ask.

### Step 2. Design of the main part

Find the files that carry the core of the change and review them first. Design problems make the rest of the review moot, so report them before going further.

Read the surrounding code, not only the changed lines: the whole function, the whole file, the callers.

| Question | Skill to apply |
| --- | --- |
| Does each new piece of logic live in the unit that owns the data or the responsibility? Is there business logic in an entry point, or a coordinator doing the work itself? | `grasp` |
| Does a unit now have a second reason to change? Does adding the next variant require editing this code again? Does policy depend on a mechanism (database, network, framework)? Is a contract wider than its clients need, or broken by an implementation? | `solid` |
| Is a pattern missing where the same type switch or wiring repeats? Is a pattern present without a need: one implementation behind an interface, a factory for one product? | `design-patterns` |
| Does the change fit the existing architecture and conventions, or introduce a second way of doing the same thing? | read neighbouring code |
| Does it belong in this codebase, or in a library or another service? | judgement |

### Step 3. Correctness

Does the code do what the author intended, and is that good for its users (end users and the developers who will call it)?

- **Trace the main path** with a concrete input. Then the failure path.
- **Edge cases:** empty, null/absent, zero, negative, maximum, duplicate, unordered, very large, malformed input; first and last iteration; timeouts and partial failure.
- **State and concurrency:** shared mutable state, races, ordering assumptions, re-entrancy, idempotency of retried operations, transactions left open.
- **Error handling:** are failures detected, reported with enough context, and not swallowed? Are resources released on every path?
- **Contracts:** does a changed signature, schema or default break existing callers, stored data or other services? Is the change backward compatible where it must be?
- **Security and privacy:** untrusted input validated at the boundary; no injection through string-built queries or commands; authorization checked, not only authentication; no secrets or personal data in code, logs or errors.
- **Performance:** work inside loops that could be outside; queries or remote calls per item; unbounded growth of memory or result sets. Raise only what is plausible at real data sizes.
- **User-visible behaviour:** for UI or API changes, the behaviour itself needs checking, not only the code. Say if you could not run it.

Where a concern needs a specialist (security, concurrency, accessibility, internationalization, data migration), say so explicitly instead of guessing.

### Step 4. Complexity

Can the next reader understand this quickly? Could it be simpler?

- Scan each changed unit against the index in the `code-smells` skill. Report only smells the change **introduces or worsens**; pre-existing ones are out of scope unless they block this change.
- **Over-engineering:** generality, configuration, extension points or abstractions for needs that do not exist yet. Ask for the simple version now.
- **Dead and duplicate code** added by the change.
- For every complexity finding, name the fix with a technique from the `refactoring-techniques` skill ("Extract Method on lines 40-62", "Replace Nested Conditional with Guard Clauses"). A named technique is actionable; "this is hard to read" is not.

### Step 5. Tests

- Are there tests, in the same change, for the behaviour it adds or fixes?
- Would each test **fail if the code were broken**? A test that asserts nothing, mocks the unit under test, or repeats the implementation proves nothing.
- Are the cases from Step 3 (edges, failure paths) covered?
- Does a bug fix include a test that reproduces the bug?
- Are tests simple and readable? Tests are code that must be maintained and have no tests of their own.
- Are tests coupled to internals so that the next refactoring breaks them without a behaviour change?
- Did existing tests have to change? If so, was behaviour meant to change?

### Step 6. Naming, comments, style, documentation

- **Names** say what a thing is or does, at the right length, in the vocabulary the codebase already uses.
- **Comments** explain *why*, not *what*. A comment that explains what the code does is a request to simplify the code. No stale TODOs, no commented-out code.
- **Style** follows the project's style guide and linters. Anything the guide does not require is preference: label it optional. Reformatting unrelated code belongs in a separate change.
- **Consistency** with the surrounding code where no rule exists.
- **Documentation:** if the change alters how to build, test, run, configure, call or release something, the corresponding docs change with it. Removed code: its docs removed too.

### Step 7. Remaining lines

Read every remaining human-written line. If you cannot understand a piece of code, that is a finding: the next reader will not either. Ask for the code to be made clearer, not for an explanation in the review thread.

### Step 8. Verdict

Apply the standard.

| Verdict | When |
| --- | --- |
| **Approve** | No blocking findings. Optional comments may remain. |
| **Approve with comments** | Only small, unambiguous fixes remain that need no second look. |
| **Request changes** | At least one blocking finding: wrong behaviour, a design that degrades the codebase, missing tests for new behaviour, a security problem, or a change that should not be made. |

## Writing findings

Each finding has: location, label, what is wrong, why it matters, and a way forward.

```
<label> (<blocking | non-blocking>): <subject>
<why it matters; evidence>
<suggested direction, with the technique or principle named>
```

| Label | Meaning | Blocks? |
| --- | --- | --- |
| `issue` | A concrete problem: bug, broken contract, security hole, design that harms the codebase | Usually |
| `todo` | Small, necessary change | Yes |
| `suggestion` | A proposed improvement, with reason | State it explicitly |
| `question` | Something you do not understand or suspect; may be nothing | No, until answered |
| `nitpick` | Preference or trivial polish | Never |
| `thought` / `note` | An idea or information for later; not for this change | Never |
| `praise` | Something done well, and why | n/a |

Rules:

- **State blocking or non-blocking on every finding.** The author must never have to guess.
- **Explain why.** Name the principle, smell or failing scenario: "`issue (blocking)`: `total()` returns 0 for an empty cart but callers divide by it (checkout/summary:88)".
- **Point at the problem; do not rewrite the change.** Give direction and, where it helps, a short sketch. The fix is the author's.
- **One finding per problem.** If the same thing occurs many times, report it once with the list of locations.
- **Evidence over suspicion.** If you have not confirmed something, label it `question`.
- **Say what is good.** At least one specific, honest `praise` when there is something to praise. None if there is not.
- **Stay in scope.** Problems in untouched code go under "Out of scope", not into the verdict.

## Output format

```
## Summary
<1-2 sentences: what the change does, in your words>

## Verdict
<Approve | Approve with comments | Request changes> — <one-line reason>

## Blocking
1. <path:line> — issue (blocking): <subject>
   Why: <reason, principle or scenario>
   Direction: <named technique or approach>

## Non-blocking
1. <path:line> — suggestion (non-blocking): <subject> ...
2. <path:line> — nitpick: <subject>

## Good
- <path:line> — <what and why>

## Not reviewed / needs a specialist
- <files skipped, behaviour not run, areas needing an expert>

## Out of scope
- <pre-existing problems noticed, one line each>
```

Order findings by severity, then by file. Omit a section that is empty, except Verdict and Summary.

## Calibrating

- **Depth follows risk.** A one-line config change and a new payment flow do not get the same review. Spend the time on design and correctness of the risky parts.
- **Few strong findings beat many weak ones.** Ten nitpicks bury one blocking issue. If there is a blocking design problem, report it and skip the polish: the code will change anyway.
- **Do not demand your own design.** If the author's approach is valid, it stands, even if you would have done it differently.
- **Do not report a principle violation without a cost.** "Violates open/closed" is not a finding. "The third format will require editing three functions" is.
- **Follow-up, not scope creep.** Improvements beyond the change's purpose are suggested as follow-up work, not required here.

## Reviewing your own change

Before asking for review, run the same steps on your own diff. Additionally: remove debugging leftovers, make sure the description states what and why, split unrelated changes, and check that the tests fail without the change.
