---
description: 'Language-agnostic definition of clean code and the thresholds that signal a design problem.'
alwaysApply: true
---

# Clean code

Code is clean when all of these hold:

1. **Obvious to the next reader.** Names say what a thing is and does. No magic numbers, no decoding.
2. **No duplication.** One piece of knowledge lives in one place, so one change touches one place.
3. **Minimal moving parts.** Fewest units (functions, classes, modules, parameters, branches) that solve the problem.
4. **Covered by tests that pass.** Untested code cannot be changed safely.
5. **Cheap to change.** A typical change touches one unit, not many.

## Stop signals

When writing or touching code, treat these as a design problem, not a style issue. Diagnosis and treatment: the `code-smells` skill.

| Signal | Likely smell |
| --- | --- |
| A function needs a comment to explain a block inside it | Long Method |
| A function does not fit on one screen, or mixes levels of abstraction | Long Method |
| A unit has several unrelated reasons to change | Large Class, Divergent Change |
| More than 3-4 parameters, or a boolean parameter that switches behaviour | Long Parameter List |
| The same 2+ values travel together through several signatures | Data Clumps |
| A raw string/number/array stands for a domain concept (money, range, id, status) | Primitive Obsession |
| The same `if`/`switch` on a type or status appears in 2+ places | Switch Statements |
| One logical change forces edits in many units | Shotgun Surgery |
| A function uses another object's data more than its own | Feature Envy |
| `a.b().c().d()` | Message Chains |
| Code kept "for later", unused parameters, single-implementation abstractions | Speculative Generality, Dead Code |

## Hard rules

- Do not copy-paste a block a third time. Extract on the third occurrence.
- Do not add a parameter, flag or abstraction for a need that does not exist today.
- Do not leave dead code, commented-out code or unused parameters behind your change.
- Do not explain confusing code with a comment. Rename or extract until the comment is unnecessary.
- A smell is a hint, not a verdict. If the fix would add more parts than it removes, leave the code and say why.
