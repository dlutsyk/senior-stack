---
description: 'Language-agnostic SOLID checks for dependencies and contracts, applied when writing or changing a unit.'
alwaysApply: true
---

# SOLID checks

"Unit" is a function, class, module, component or service. "Contract" is whatever callers rely on: an interface, a signature, a data shape. Details and examples: the `solid` skill.

When you write or change a unit, check:

1. **One reason to change.** If you describe the unit with "and", or it would be edited for unrelated requests (business rule, format, storage), split it by reason. Do not split what always changes together.
2. **Extend without editing.** If adding a variant means editing an existing `if`/`switch` on a kind, and that branching exists in more than one place or has grown before, move the behaviour into the variants (interface, lookup table, function parameter).
3. **Substitutable implementations.** Every implementation of a contract works wherever the contract is expected. No overrides that throw "unsupported" or do nothing; no caller checks for a concrete type. If one implementation cannot honour the contract, the contract is too wide.
4. **Narrow contracts.** A caller depends only on what it uses. Do not pass a large object to read two fields; do not force implementers to stub methods. Group contracts by client role.
5. **Policy does not depend on mechanism.** Business logic does not construct or import databases, network clients, frameworks, clocks or vendor SDKs. It declares what it needs in its own vocabulary and receives an implementation from outside. Concrete types are wired in one place at the edge.

## Limits

- Add an abstraction only for variation that exists now or is certain, or for a dependency that is external, slow, volatile or non-deterministic. One implementation and no such boundary: no interface.
- A single small conditional in one place is not a violation.
- Stable, pure code (standard library, value types, pure functions) is depended on directly.
- If the fix adds more units than the problem costs, leave the code and say why.
