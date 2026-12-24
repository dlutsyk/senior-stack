---
name: solid
description: Use when a unit does too much or changes for several unrelated reasons, when adding a variant means editing existing code or a growing if/switch chain, when a subtype or implementation breaks callers of the base contract, when an interface or parameter object forces clients to depend on things they do not use, when business logic depends directly on a database, framework, network or clock, or when the user asks for a SOLID review or mentions SRP, OCP, LSP, ISP or DIP. Language-agnostic, with pseudocode.
disable-model-invocation: true
---

# SOLID

Five principles for arranging dependencies and contracts so that a change stays local. They are diagnostic questions, not construction rules: use them to explain why a piece of code is hard to change and what shape would be cheaper.

Related: which unit should own a responsibility is the `grasp` skill; symptoms are in the `code-smells` skill; safe steps to the fix are in the `refactoring-techniques` skill; the structures that result are in the `design-patterns` skill.

"Class" below means any unit that owns data and behaviour: a class, module, function, component, service or package. "Interface" means any contract a caller relies on: a declared interface, a function signature, a set of fields, a message schema. The principles apply at every size, from a function to a service.

## Quick reference

| | Principle | Question to ask | Typical symptom |
| --- | --- | --- | --- |
| S | Single Responsibility | Who asks for changes to this unit? More than one group? | A unit edited for unrelated reasons; merge conflicts in one file |
| O | Open/Closed | Can I add the next variant without editing working code? | The same `switch` on a type grows with every feature |
| L | Liskov Substitution | Can every implementation stand in for the contract without the caller noticing? | `if x is SpecialKind`; overrides that throw or do nothing |
| I | Interface Segregation | Does each client depend only on what it uses? | Wide interfaces; implementations with empty methods; unused parameters and fields |
| D | Dependency Inversion | Does policy depend on detail, or the other way round? | Business rules that cannot be tested without a database or network |

## Procedure

1. **Start from a concrete pain**: a change that was hard, a test that cannot be written, a bug caused by an unexpected variant. Do not audit code for principles in the abstract.
2. **Find the principle** using the questions above. Often one pain maps to one principle.
3. **Propose the smallest change** that makes the next similar change local.
4. **Check the cost.** If the fix adds more units than the pain justifies, say so and leave the code.

## S: Single Responsibility

**A unit should have one reason to change.** A "reason" is a source of change requests: one stakeholder, one business rule set, one external system. It is not "does one thing": a unit may do several things if they all change together for the same reason.

**Signs**
- You describe the unit with "and": "validates the order *and* formats the email *and* writes the audit row".
- Different people or teams edit the same unit for unrelated features.
- A change to presentation risks breaking a calculation in the same unit.
- Its dependencies fall into unrelated groups (HTTP + SQL + PDF).

```
// violation: three reasons to change
class Employee
  method calculatePay(): Money        // changes when finance rules change
  method reportHours(): String        // changes when the report format changes
  method save()                       // changes when the storage schema changes

// fix: one unit per reason; shared data stays a plain record
record EmployeeData { id, name, rate, hours }
class PayCalculator   { method pay(e: EmployeeData): Money }
class HoursReport     { method render(e: EmployeeData): String }
class EmployeeStore   { method save(e: EmployeeData) }
```

**Fix with:** Extract Class, Extract Method, Move Method.

**Do not over-apply:** splitting things that always change together creates Shotgun Surgery. One reason spread over five units is as bad as five reasons in one. Cohesion is the test: what changes together stays together.

## O: Open/Closed

**A unit should be open for extension and closed for modification.** New behaviour arrives as new code plugged into a stable extension point, not as edits to code that already works.

**Signs**
- Every new kind (payment method, file format, user role) means editing the same function.
- The same `switch`/`if` chain on a type code exists in several places.
- A "small" feature touches code that many other features depend on.

```
// violation: every new shape edits this function
method area(shape): Number
  if shape.kind == CIRCLE: return PI * shape.r * shape.r
  if shape.kind == RECT:   return shape.w * shape.h
  // next shape: edit here, and in draw(), and in export()

// fix: the variant carries its own behaviour
interface Shape { method area(): Number }
class Circle implements Shape { method area() return PI * r * r }
class Rect   implements Shape { method area() return w * h }
// next shape: add one unit, touch nothing else

// equivalent without types: a registry
areaOf = { CIRCLE: circleArea, RECT: rectArea }
method area(shape) return areaOf[shape.kind](shape)
```

**Fix with:** Replace Conditional with Polymorphism, Replace Type Code with State/Strategy; patterns Strategy, Decorator, Template Method, Observer; or simply a function parameter or a lookup table.

**Do not over-apply:** an extension point is justified by variation that exists or is known to be coming, not by imagination. The first variant gets a plain implementation; the second may get an `if`; the extension point is earned when the same axis varies again. A single small `switch` in one place is fine. Nothing can be closed against every kind of change: choose the axis that actually moves.

## L: Liskov Substitution

**Code written against a contract must work with every implementation of that contract, without knowing which one it has.** Substitutability is about behaviour, not about type declarations compiling.

An implementation honours the contract when it:
- accepts at least everything the contract accepts (does not strengthen preconditions),
- guarantees at least everything the contract promises (does not weaken postconditions),
- preserves the contract's invariants,
- signals only the failures the contract allows,
- causes no side effects the caller could not expect.

**Signs**
- Callers check the concrete type: `if account is FrozenAccount: skip`.
- An override throws "not supported", returns a dummy, or silently does nothing.
- A subtype narrows input ("this one must not be called with zero").
- Tests for the base contract fail when run against one implementation.

```
// violation
class Bird               { method fly() }
class Penguin extends Bird
  method fly() fail "cannot fly"          // callers of Bird.fly() break

// fix: the contract says only what all implementations can do
interface Bird       { method eat() }
interface FlyingBird extends Bird { method fly() }
class Sparrow implements FlyingBird
class Penguin implements Bird

// classic data example
class Rectangle { method setWidth(w); method setHeight(h); method area() }
class Square extends Rectangle             // setWidth also changes height:
                                           // caller's "set w, set h, expect w*h" breaks
// fix: no inheritance between them; both implement Shape { area() }, both immutable
```

**Fix with:** Replace Inheritance with Delegation, Extract Interface (a narrower contract that all can honour), Extract Superclass (pull the truly common part into a new parent), Push Down Method.

**Test for it:** write one test suite against the contract and run it for every implementation.

**Note:** this applies to any polymorphism, not only class inheritance: implementations of an interface, functions passed as callbacks, alternative services behind the same API, versions of a message schema.

## I: Interface Segregation

**No client should be forced to depend on things it does not use.** Many small, role-specific contracts are better than one general-purpose contract.

**Signs**
- An implementation leaves methods empty or failing because the interface demands them.
- A function receives a large object and reads two fields.
- A change to one method forces recompiling, retesting or redeploying clients that never call it.
- A test double needs twenty stubbed methods to test one call.

```
// violation
interface Machine
  method print(doc); method scan(doc); method fax(doc)

class SimplePrinter implements Machine
  method print(doc) ...
  method scan(doc) fail "unsupported"
  method fax(doc)  fail "unsupported"

// fix: one contract per role; a unit implements the roles it has
interface Printer { method print(doc) }
interface Scanner { method scan(doc) }
class SimplePrinter implements Printer
class OfficeMachine implements Printer, Scanner

// same idea for data
method shippingLabel(order: Order)                 // depends on the whole Order
method shippingLabel(to: Address, weight: Weight)  // depends on what it uses
```

**Fix with:** Extract Interface (named after the client's role, not the implementer), Preserve Whole Object in reverse (pass the narrow values), Introduce Parameter Object for a cohesive subset.

**Do not over-apply:** a one-method interface per method scatters a concept. Group by client role: what one kind of client uses together stays in one contract. A violation of this principle and of Liskov often appear together; narrowing the contract fixes both.

## D: Dependency Inversion

**High-level policy should not depend on low-level detail. Both should depend on an abstraction, and the abstraction is owned by the policy side.** "Policy" is what the business cares about; "detail" is the mechanism: database, HTTP, file system, framework, vendor SDK, clock, randomness.

**Signs**
- A business rule constructs its own collaborators (`new SqlDatabase()`, a direct import of a vendor client).
- Core logic cannot be tested without starting infrastructure.
- Swapping a vendor or a storage engine means editing business code.
- Framework types (request, ORM entity, UI event) appear in domain signatures.

```
// violation: policy knows the mechanism
class OrderService
  method place(order)
    db = new PostgresClient(...)
    db.insert("orders", order)
    new SmtpMailer().send(order.email, "Thanks")

// fix: policy declares what it needs; details implement it; wiring happens at the edge
interface OrderRepository { method save(order) }       // declared next to OrderService
interface Notifier        { method orderPlaced(order) }

class OrderService
  constructor(orders: OrderRepository, notifier: Notifier)
  method place(order)
    orders.save(order)
    notifier.orderPlaced(order)

class PostgresOrderRepository implements OrderRepository ...
class EmailNotifier implements Notifier ...

// composition root: the only place that knows the concrete types
service = new OrderService(new PostgresOrderRepository(pool), new EmailNotifier(smtp))
```

**The inversion** is in ownership and direction: the contract is expressed in the policy's vocabulary (`OrderRepository.save(order)`, not `SqlTable.insert(row)`), lives with the policy, and the detail depends on it. Passing a dependency in (dependency injection) is the technique; who owns the contract is the principle.

**Fix with:** Extract Interface on the policy side, pass collaborators as constructor or function parameters, Adapter around third-party code, one composition root that wires concrete types.

**Do not over-apply:**
- Stable, deterministic things need no abstraction: the standard library, pure functions, value types.
- An interface with one implementation and no boundary behind it is Speculative Generality. Abstract what is volatile, slow, external or non-deterministic.
- A DI container is optional. Plain parameters are dependency injection.

## How the principles interact

- **S and I** are the same idea at two scales: S groups by reason to change inside a unit, I groups by client at its surface.
- **O depends on L:** an extension point only works if every plugged-in variant honours the contract.
- **O depends on D:** you extend through an abstraction owned by the stable side.
- **Tension, S vs cohesion:** too much splitting produces many tiny units and Shotgun Surgery. Stop when the next change would be local.
- **Tension, O and D vs simplicity:** every abstraction is a cost paid now for a change that may not come. Require evidence of the variation.

## Review output format

```
| Location | Principle | Evidence | Cost today | Proposal |
| --- | --- | --- | --- | --- |
| orders/service:20-140 | D | constructs SQL client and mailer inside place() | no unit test without DB and SMTP | declare OrderRepository and Notifier beside the service; inject |
| export/render:55 | O | switch on format in render(), size(), mime() | 4th format touches 3 functions | Format interface with one unit per format |
```

After the table, list what you checked and found acceptable, with the reason ("single switch, two cases, no third in sight").

## When to leave the code alone

- Small scripts, prototypes and throwaway code.
- Code that is stable, tested and not on the path of any planned change.
- A violation whose fix adds more moving parts than it removes.
- Performance-critical paths where indirection has a measured cost.

A principle earns its place by making a real, expected change cheaper. If you cannot name that change, do not restructure.
