---
description: 'Language-agnostic GRASP rules for deciding which unit owns a piece of logic, data, creation or coordination.'
alwaysApply: true
---

# Responsibility placement

Before adding logic, decide where it belongs. Ask in order and stop at the first that fits. Details and examples: the `grasp` skill.

1. **Who has the data?** Put the behaviour in the unit that holds the information it needs. Do not pull data out of an object to compute on it elsewhere.
2. **Creating something?** The unit that contains it, records it, uses it closely or holds its initial data creates it. Complex creation goes to a dedicated factory or builder.
3. **Entry from outside (UI, HTTP, queue, timer)?** The entry point only translates input and output. A separate use-case unit coordinates the steps and delegates. Business rules live in neither of them, but in the domain units.
4. **Varies by type?** The varying types carry the behaviour. Do not branch on a kind in the caller.
5. **Fits no domain concept, or would drag infrastructure into one?** Create a purpose-built unit for it (repository, gateway, mapper, formatter). Do not create one for business rules that a domain unit could own.
6. **Depends on something external or unstable?** Put a stable interface, in your own vocabulary, between it and the rest. Keep vendor and wire types behind that interface.

## Judge every placement by

- **Coupling:** does this add a dependency on something that changes often, or make a unit know another's internals? Prefer the option with fewer and more stable dependencies.
- **Cohesion:** does this give the unit a job unrelated to its others? If the unit becomes hard to name, the responsibility belongs elsewhere.

## Do not

- Put business rules in handlers, views, controllers or "service/manager/helper/utils" units while domain units hold only data.
- Let one coordinator do the work itself instead of delegating.
- Navigate through an object to its collaborators' internals (`a.b().c().d()`).
- Add an intermediary layer that only forwards calls.
- Add indirection or an interface for variation that does not exist yet.
