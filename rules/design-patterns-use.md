---
description: 'Guardrails for introducing design patterns: pain first, simplest form, composition over inheritance.'
alwaysApply: true
---

# Using design patterns

A pattern is a named solution to a recurring design pain. It is not a goal, a sign of quality or a default structure.

## Before introducing one

1. **Name the pain in one sentence**, in terms of today's code: "adding a payment type means editing five switch statements". No sentence, no pattern.
2. **Check the built-in form.** First-class functions, closures, modules, iterators, generics and the framework in use already implement many patterns (Strategy, Command, Iterator, Observer, Singleton, Factory). Use the built-in form.
3. **Pick the smallest form that removes the pain.** A function parameter beats a Strategy hierarchy; a map of handlers beats a Factory class.
4. **Count the variants.** One implementation today means no abstraction today.

Catalog and selection guide: the `design-patterns` skill.

## Design principles behind every pattern

- **Encapsulate what varies.** Isolate the part that changes from the part that stays.
- **Program to an interface, not an implementation.** Depend on what a collaborator does, not on what it is.
- **Favour composition over inheritance.** Inheritance fixes one axis of variation at compile time and exposes the parent's internals; composition can be swapped and combined.

## Do not

- Add a pattern "for future flexibility".
- Rename ordinary code to a pattern name (`UserManagerFactoryProvider`) without the structure or the need.
- Use Singleton as a global variable. Pass the dependency in.
- Use inheritance to reuse code between units that are not substitutable for each other.
- Keep a pattern after its reason is gone. Collapse it back.
