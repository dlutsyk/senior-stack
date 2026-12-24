---
name: code-smells
description: Use when reviewing or auditing code quality, when code is hard to change or understand, when asked "what is wrong with this code", "find smells", "why is this hard to maintain", or before refactoring to decide what to fix first. Language-agnostic catalog of code smells (long method, large class, primitive obsession, switch statements, shotgun surgery, feature envy, duplicate code, dead code and others) with signs, causes, treatments and cases where the smell is acceptable.
disable-model-invocation: true
---

# Code smells

A smell is a surface symptom that usually, not always, points to a deeper design problem. This skill diagnoses. The treatments it names are described step by step in the `refactoring-techniques` skill; patterns it names are in the `design-patterns` skill.

"Class" below means any unit that owns data and behaviour: a class, module, component, closure or file. "Method" means any function. Apply the same reasoning in non-OO code.

## How to use

1. **Locate.** Scan the code against the index below. Note file and line for each hit.
2. **Confirm the pain.** A smell matters only if it makes a real change harder, hides a bug or blocks understanding. State that cost in one sentence. No cost: skip it.
3. **Rank.** Fix first what blocks the change at hand, then what is touched most often. Ignore smells in code nobody edits.
4. **Treat.** Pick the smallest technique from the entry's "Treat with" list. One technique, tests, next.
5. **Report.** For a review, output a table: location, smell, cost, proposed technique. Do not rewrite unasked.

## Index

| Group | Smell | One-line sign |
| --- | --- | --- |
| Bloaters | Long Method | A function you must scroll or annotate to follow |
| | Large Class | Many fields, many methods, several topics |
| | Primitive Obsession | Raw values standing in for domain concepts |
| | Long Parameter List | More than 3-4 parameters |
| | Data Clumps | The same group of values everywhere together |
| Misused OO | Switch Statements | The same type-based branching repeated |
| | Temporary Field | A field that is meaningful only sometimes |
| | Refused Bequest | A subtype ignores or breaks what it inherits |
| | Alternative Classes with Different Interfaces | Two units do the same job under different names |
| Change preventers | Divergent Change | One unit changes for many unrelated reasons |
| | Shotgun Surgery | One reason for change touches many units |
| | Parallel Inheritance Hierarchies | Adding a subtype here forces one there |
| Dispensables | Comments | Comments explaining what the code does |
| | Duplicate Code | The same logic in 2+ places |
| | Lazy Class | A unit that does too little to justify itself |
| | Data Class | Fields and accessors, no behaviour |
| | Dead Code | Unreachable or unused code |
| | Speculative Generality | Abstractions for needs that never came |
| Couplers | Feature Envy | A method more interested in another unit's data |
| | Inappropriate Intimacy | Two units reach into each other's internals |
| | Message Chains | `a.b().c().d()` |
| | Middle Man | A unit that only forwards calls |
| | Incomplete Library Class | A library lacks something and cannot be edited |

## Bloaters

Code that has grown too big to work with. It accumulates gradually; nobody writes it on purpose.

### Long Method

- **Signs:** more than about ten lines of real logic; blocks separated by blank lines or comments; several levels of nesting; many local variables.
- **Why it hurts:** hard to name, hard to reuse, hides duplication, every edit risks the whole function.
- **Treat with:** Extract Method (first choice). Locals in the way: Replace Temp with Query, Introduce Parameter Object, Preserve Whole Object. Still tangled: Replace Method with Method Object. Conditionals: Decompose Conditional. Loop bodies: Extract Method on the body.
- **Leave it when:** it is a flat sequence of equally trivial steps with no branching (a long but linear setup or mapping).

```
// smell
method printOwing()
  printBanner()
  // print details
  print("name: " + name)
  print("amount: " + getOutstanding())

// treated
method printOwing()
  printBanner()
  printDetails(getOutstanding())
```

### Large Class

- **Signs:** many fields; many methods; field-name prefixes that form groups (`billingStreet`, `billingCity`); methods that use only a subset of the fields.
- **Why it hurts:** nobody holds it in their head; unrelated changes collide; duplication hides inside.
- **Treat with:** Extract Class (a cohesive subset of fields and methods), Extract Subclass (behaviour used only in some cases), Extract Interface (clients use distinct subsets). UI unit holding domain data: Duplicate Observed Data.

### Primitive Obsession

- **Signs:** strings for ids, phone numbers, currency, status; numeric type codes (`ROLE_ADMIN = 1`); arrays or maps used as records with string keys; validation of the same primitive repeated.
- **Why it hurts:** rules about the value (format, range, comparison) have no home and get duplicated; invalid values travel freely.
- **Treat with:** Replace Data Value with Object; Introduce Parameter Object or Preserve Whole Object for groups; Replace Type Code with Class / Subclasses / State-Strategy; Replace Array with Object.
- **Leave it when:** the value has no rules and no behaviour of its own.

```
// smell
method schedule(startIso: String, endIso: String)

// treated
method schedule(period: DateRange)   // DateRange validates start <= end, offers contains(), overlaps()
```

### Long Parameter List

- **Signs:** more than 3-4 parameters; boolean flags; parameters the callee could obtain itself; callers passing fields of one object one by one.
- **Why it hurts:** call sites are unreadable and easy to get wrong; every new need adds another.
- **Treat with:** Replace Parameter with Method Call (callee can compute it), Preserve Whole Object (values come from one object), Introduce Parameter Object (values belong together), Replace Parameter with Explicit Methods (flag parameters).
- **Leave it when:** removing a parameter would create an unwanted dependency between the units.

### Data Clumps

- **Signs:** the same 3+ values appear together as fields in several classes or as parameters in several signatures. Test: delete one value; do the others lose meaning?
- **Treat with:** Extract Class for fields; Introduce Parameter Object or Preserve Whole Object for parameters. Then move behaviour that uses the clump into the new unit.

## Misused OO

Incomplete or incorrect use of polymorphism and inheritance.

### Switch Statements

- **Signs:** a `switch` or `if/else if` chain on a type code, kind or status; the same chain repeated in several places; adding a kind means finding every chain.
- **Why it hurts:** variants are scattered across the codebase instead of each living in one place.
- **Treat with:** Extract Method + Move Method to put the switch where the data lives, then Replace Type Code with Subclasses or State/Strategy, then Replace Conditional with Polymorphism. Few cases calling the same method with different arguments: Replace Parameter with Explicit Methods. Null branch: Introduce Null Object.
- **Leave it when:** the switch is a single one, performs simple actions, or is the one place that maps a code to an implementation (a factory).

```
// smell: this chain exists in area(), draw(), export()
if shape.kind == CIRCLE: ...
else if shape.kind == SQUARE: ...

// treated
interface Shape { area(); draw(); export() }
class Circle implements Shape ...
class Square implements Shape ...
```

### Temporary Field

- **Signs:** fields empty or null most of the time and set only for one algorithm; methods guarding with "is this field set?".
- **Treat with:** Extract Class for the fields plus the code using them (often becomes Replace Method with Method Object); Introduce Null Object to remove the existence checks.

### Refused Bequest

- **Signs:** a subtype uses a fraction of what it inherits; overrides methods to do nothing or throw; inheritance chosen only to reuse some code.
- **Why it hurts:** the subtype is not substitutable, so callers of the parent type break on it.
- **Treat with:** Replace Inheritance with Delegation when the "is-a" relation is false; Extract Superclass to pull the genuinely shared part into a new common parent.

### Alternative Classes with Different Interfaces

- **Signs:** two units do the same job with different method names or signatures.
- **Treat with:** Rename Method, Move Method, Add Parameter, Parameterize Method until the interfaces match; then Extract Superclass or delete one of them.
- **Leave it when:** the units live in different libraries you do not own. Wrap with an Adapter.

## Change preventers

One change in one place forces many changes elsewhere.

### Divergent Change

- **Signs:** you edit the same class for unrelated reasons ("new product type", "new export format", "new tax rule").
- **Treat with:** Extract Class, one class per reason to change. Shared behaviour across the results: Extract Superclass / Extract Subclass.

### Shotgun Surgery

- **Signs:** one small conceptual change needs many small edits in many classes; easy to miss one.
- **Why it hurts:** the opposite of Divergent Change: one responsibility is spread too thin.
- **Treat with:** Move Method and Move Field to gather the responsibility in one class (create one if none fits). Classes left nearly empty: Inline Class.

### Parallel Inheritance Hierarchies

- **Signs:** creating a subclass in one hierarchy always requires a subclass in another; matching name prefixes across the two.
- **Treat with:** make instances of one hierarchy refer to instances of the other, then Move Method and Move Field until the referring hierarchy can be removed.
- **Leave it when:** merging would produce uglier code than the duplication of structure.

## Dispensables

Something pointless whose absence would make the code cleaner.

### Comments

- **Signs:** a comment explains what a block does, restates the code, or apologises for it.
- **Why it hurts:** the comment masks code that should have been made obvious, and it drifts out of date.
- **Treat with:** Extract Variable (explain an expression), Extract Method (explain a block; the comment text becomes the name), Rename Method, Introduce Assertion (state a required condition).
- **Leave it when:** it explains *why* (a non-obvious constraint, a deliberate trade-off) or a genuinely complex algorithm after simplification failed.

### Duplicate Code

- **Signs:** identical or near-identical fragments; same algorithm with different details; same conditional sequence in several places.
- **Treat with:** same class: Extract Method. Sibling subclasses: Extract Method + Pull Up Method / Pull Up Field / Pull Up Constructor Body; similar but not equal: Form Template Method; different algorithms with the same result: Substitute Algorithm. Unrelated classes: Extract Superclass or Extract Class. Repeated conditions leading to the same result: Consolidate Conditional Expression; same code in all branches: Consolidate Duplicate Conditional Fragments.
- **Leave it when:** the fragments look alike but represent different knowledge that will change independently. Merging them couples unrelated things.

### Lazy Class

- **Signs:** a class that does almost nothing, left over after refactoring or built for a future that did not come.
- **Treat with:** Inline Class; for a near-empty subclass, Collapse Hierarchy.

### Data Class

- **Signs:** only fields, getters and setters; all logic on that data lives in other classes.
- **Treat with:** Encapsulate Field, Encapsulate Collection; find client code that manipulates the data and Move Method / Extract Method it into the data class; then Remove Setting Method and Hide Method for accessors nobody should use.
- **Leave it when:** it is a deliberate transfer object at a boundary (request, response, row, message). Keep it dumb and keep it at the boundary.

### Dead Code

- **Signs:** unused variables, parameters, fields, methods, classes; branches that cannot execute; code after an unconditional return.
- **Treat with:** delete it. Version control remembers. Unneeded class: Inline Class or Collapse Hierarchy. Unneeded parameter: Remove Parameter.

### Speculative Generality

- **Signs:** abstract class with one subclass; interface with one implementation and no boundary reason; unused parameters, hooks, config options; "we might need it".
- **Treat with:** Collapse Hierarchy, Inline Class, Inline Method, Remove Parameter; delete unused fields.
- **Leave it when:** you are building a framework or library whose users need the extension points, or the only callers are tests of code that is otherwise used.

## Couplers

Excessive coupling between units, or what appears when coupling is replaced by excessive delegation.

### Feature Envy

- **Signs:** a method calls several getters of another object to compute something.
- **Rule:** things that change together belong together; keep data and the functions that use it in one place.
- **Treat with:** Move Method; if only part of the method envies, Extract Method then Move Method. Uses data from several classes: move it to the one whose data it uses most.
- **Leave it when:** behaviour is intentionally kept apart from data (Strategy, Visitor).

```
// smell
class Invoice
  method shippingLabel(): String
    return customer.name + ", " + customer.street + ", " + customer.city

// treated
class Customer
  method addressLine(): String ...
```

### Inappropriate Intimacy

- **Signs:** one class uses the private fields and methods of another; two classes know each other in both directions.
- **Treat with:** Move Method / Move Field to put pieces where they are used; Extract Class for the shared part; Hide Delegate; Change Bidirectional Association to Unidirectional; for subclass-superclass intimacy, Replace Inheritance with Delegation.

### Message Chains

- **Signs:** `a.getB().getC().getD()`; the client depends on the whole navigation structure.
- **Treat with:** Hide Delegate; or find what the end of the chain is used for, Extract Method it and Move Method it up the chain.
- **Leave it when:** hiding would turn intermediate classes into Middle Men. Fluent builders and stream pipelines that return the same type are not this smell.

### Middle Man

- **Signs:** most methods of a class just delegate to another class.
- **Treat with:** Remove Middle Man; for a few forwarding methods, Inline Method.
- **Leave it when:** the delegation is deliberate: Proxy, Decorator, Facade, or an anti-corruption boundary.

### Incomplete Library Class

- **Signs:** a library lacks a method you need and you cannot change it.
- **Treat with:** one or two methods: Introduce Foreign Method. Many: Introduce Local Extension (wrapper or subclass).

## Review output format

```
| Location | Smell | Cost today | Proposed technique |
| --- | --- | --- | --- |
| billing/invoice:42-118 | Long Method | tax rule change touches 3 unrelated blocks | Extract Method x3, Decompose Conditional |
```

Follow the table with the smells you saw and chose not to report, with the reason ("stable code, no pending change").
