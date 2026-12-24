---
name: design-patterns
description: Use when a design pattern is named or requested (Factory Method, Abstract Factory, Builder, Prototype, Singleton, Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy, Chain of Responsibility, Command, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor), when someone asks which pattern fits a problem, when designing an extension point, plugin mechanism, undo, event system, object creation scheme, wrapper around third-party code or swappable behaviour, or when reviewing code for missing, misused or over-engineered patterns. Language-agnostic, with pseudocode.
disable-model-invocation: true
---

# Design patterns

22 classic patterns, described without reference to a language. A pattern is a named, proven shape for a recurring design problem. It is a description of an idea, not code to copy: the same pattern is a class hierarchy in one language, a function parameter in another and a built-in feature in a third.

Related: finding the problem first is the `code-smells` skill; reaching a pattern through safe steps is the `refactoring-techniques` skill.

## Procedure

1. **Name the pain** in one sentence about today's code or a requirement that exists today. Not "we might need".
2. **Look it up** in the selection table. No row matches: probably no pattern is needed.
3. **Check the built-in form** (see the table below). If the language or framework already provides it, use that and stop.
4. **Read the entry** in the reference file. Check "Skip it when" before "Shape".
5. **Apply the smallest form.** One interface and two implementations, or one function parameter, is often the whole pattern.
6. **Name things by domain role**, not by pattern (`PricingPolicy`, not `PricingStrategyImpl`), unless the pattern name is the clearest word.

## Selection: from pain to pattern

### Creating objects: `references/creational.md`

| Pain | Pattern |
| --- | --- |
| Code must create objects without knowing their concrete type; subtypes decide | Factory Method |
| Families of related objects must be created together and stay consistent | Abstract Factory |
| An object needs many optional parts or a multi-step assembly; constructors explode | Builder |
| Need a copy of an object without depending on its concrete type | Prototype |
| Exactly one instance of something must exist and be reachable | Singleton (usually: do not) |

### Assembling objects: `references/structural.md`

| Pain | Pattern |
| --- | --- |
| A useful unit has the wrong interface for the code that needs it | Adapter |
| Two independent axes of variation multiply into a class explosion | Bridge |
| Clients must treat single items and nested groups uniformly | Composite |
| Need to add responsibilities to objects dynamically and in combinations | Decorator |
| A complex subsystem needs one simple entry point | Facade |
| Huge number of similar objects exhaust memory | Flyweight |
| Need to control access to an object: lazy load, cache, check, log, remote | Proxy |

### Distributing behaviour: `references/behavioral.md`

| Pain | Pattern |
| --- | --- |
| A request must pass through a sequence of handlers, any of which may handle or stop it | Chain of Responsibility |
| An operation must be queued, logged, scheduled, undone or passed around as data | Command |
| Clients must traverse a collection without knowing its structure | Iterator |
| Many components talk to each other directly and cannot be reused apart | Mediator |
| Need to save and restore an object's state without exposing its internals | Memento |
| Several objects must react when another changes, without it knowing them | Observer |
| Behaviour depends on the current state and state-based conditionals sprawl | State |
| An algorithm must be swappable at runtime; variants are selected by conditionals | Strategy |
| Several algorithms share a skeleton and differ in some steps | Template Method |
| New operations must be added to a stable object structure without changing its classes | Visitor |

## Built-in forms

Check before writing any structure by hand.

| Pattern | Usually already provided by |
| --- | --- |
| Strategy, Command (simple), Template Method | A function passed as an argument; closures |
| Iterator | The language's iteration protocol, generators, streams |
| Observer | Event emitters, signals, reactive values, pub/sub libraries |
| Singleton | A module-level value; a dependency-injection container scope |
| Factory Method | A plain function that returns an interface type; a lookup table of constructors |
| Prototype | Built-in copy/clone, spread, structural copy |
| Decorator | Function composition, higher-order functions, middleware, language decorators |
| Chain of Responsibility | Middleware pipelines, interceptors |
| Builder | Named and default parameters, option records |
| Visitor | Pattern matching over a sealed/union type |
| State | A tagged union plus a transition function |
| Adapter, Facade, Proxy | No built-in; they are just a small wrapping unit |

## Telling similar patterns apart

| Pair | Difference |
| --- | --- |
| Strategy vs State | Same shape. Strategy: the client picks the algorithm; variants are unaware of each other. State: the variants represent conditions and switch the context from one to another. |
| Strategy vs Template Method | Strategy varies a whole algorithm by composition, swappable at runtime. Template Method varies steps by inheritance, fixed at compile time. |
| Adapter vs Facade vs Proxy vs Decorator | Adapter: changes an interface to fit an existing one. Facade: defines a new, simpler interface over many objects. Proxy: same interface, controls access. Decorator: same interface, adds behaviour, stackable. |
| Decorator vs Composite | Both recursive. Decorator has one child and adds to it. Composite has many children and sums them up. |
| Factory Method vs Abstract Factory vs Builder | Factory Method: one product, chosen by a subtype or function. Abstract Factory: a set of matching products. Builder: one complex product, step by step. |
| Command vs Strategy | Command turns *a request* into an object (what to do, when, undo). Strategy turns *how to do it* into an object. |
| Mediator vs Observer | Mediator centralises many-to-many communication in one coordinator. Observer is a one-to-many subscription; a mediator is often implemented with it. |
| Mediator vs Facade | Facade is one-way: clients call the subsystem, the subsystem does not know the facade. Mediator is two-way: components know and talk to the mediator. |
| Chain of Responsibility vs Decorator | A chain link may stop the request. A decorator always passes it on. |
| Bridge vs Adapter | Bridge is designed up front to let two hierarchies evolve. Adapter is applied afterwards to make incompatible things work. |

## Over-engineering checks

Refuse or collapse a pattern when any of these is true:

- There is one variant and no concrete second one in sight.
- The interface exists only so a test can mock it, and the collaborator is not slow, external or non-deterministic.
- Following one call requires opening more than three files.
- The pattern has more code than the conditional it replaced, and that conditional appeared once.
- A class name contains two pattern words.
- A Singleton is used so that code can avoid passing a parameter.
- A Visitor is applied to a structure whose set of node types changes often.
- An Observer chain makes it impossible to say what happens after an event without a debugger.

Removing a pattern is a legitimate refactoring: Inline Class, Collapse Hierarchy, Replace Subclass with Fields.

## Review output format

```
| Location | Finding | Why | Proposal |
| --- | --- | --- | --- |
| notify/sender:12-80 | Missing Strategy | channel switch repeated in send(), retry(), format() | one Channel interface, three implementations |
| report/ReportBuilderFactory | Unneeded Abstract Factory | one product family, one implementation | replace with a plain constructor call |
```
