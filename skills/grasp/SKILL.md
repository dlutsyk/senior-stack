---
name: grasp
description: Use when deciding where a piece of logic or data belongs, which unit should own a responsibility, who should create an object, what should receive and coordinate an incoming request or event, how to reduce coupling or raise cohesion, where to put logic that fits no domain concept, or how to shield code from an unstable dependency; also when the user asks for a GRASP review or mentions Information Expert, Creator, Controller, Low Coupling, High Cohesion, Polymorphism, Pure Fabrication, Indirection or Protected Variations. Language-agnostic, with pseudocode.
disable-model-invocation: true
---

# GRASP: assigning responsibilities

Nine principles that answer one recurring design question: **which unit should be responsible for this?** A responsibility is either *knowing* something (data, related objects, derived values) or *doing* something (computing, creating, coordinating, controlling).

Use them while designing, at the moment you decide where new code goes, and in review, to explain why code sits in the wrong place.

Related: checking dependencies and contracts of a finished unit is the `solid` skill; symptoms of misplaced responsibilities are in the `code-smells` skill; moving them safely is the `refactoring-techniques` skill; resulting structures are in the `design-patterns` skill.

"Class" below means any unit that owns data and behaviour: a class, module, component, function with closed-over state, service. "Object" means an instance or value of it.

## Quick reference

| Principle | Question it answers | Short answer |
| --- | --- | --- |
| Information Expert | Who should do this work? | The unit that has the information needed |
| Creator | Who should create this object? | The unit that contains, records, closely uses it, or holds its initial data |
| Controller | Who receives a request from outside the core? | A non-UI unit that represents the use case or the system, and delegates |
| Low Coupling | How to limit the impact of change? | Assign so that dependencies stay few and point at stable things |
| High Cohesion | How to keep units focused and understandable? | Assign so that a unit's responsibilities are closely related |
| Polymorphism | How to handle behaviour that varies by type? | Give the behaviour to the types that vary; no type checks |
| Pure Fabrication | Where to put work that fits no domain concept? | In an invented unit that exists only to keep the others cohesive and decoupled |
| Indirection | How to avoid direct coupling between two units? | Put an intermediary between them |
| Protected Variations | How to shield units from instability in others? | Put a stable interface around the point that varies |

Low Coupling and High Cohesion are the two evaluative principles: every other choice is judged by them. When two principles suggest different homes for a responsibility, pick the one that gives lower coupling and higher cohesion.

## Procedure

1. **State the responsibility** in one sentence: "compute the order total", "create a line item", "handle the checkout request".
2. **Try Information Expert first.** Who holds the data this needs?
3. **Creation?** Apply Creator. **Entry from outside?** Apply Controller.
4. **Check the candidate** against Low Coupling and High Cohesion. Does it gain an unrelated job or a new dependency on something volatile?
5. **If the natural owner fails the check**, look at the remaining four: behaviour varies by type (Polymorphism), no domain home (Pure Fabrication), direct dependency is harmful (Indirection), dependency is unstable (Protected Variations).
6. **Prefer the earliest principle that works.** The first three place code in existing units; the last four add units. Add a unit only when the check in step 4 fails.

## 1. Information Expert

**Problem:** what is the basic rule for assigning a responsibility?
**Solution:** assign it to the unit that has the information needed to fulfil it.

```
// misplaced: the caller pulls data out and computes
method orderTotal(order): Money
  total = 0
  for line in order.lines:
    total += line.product.price * line.quantity
  return total

// placed by expertise: each unit answers for what it knows
class Product   { method price(): Money }
class LineItem  { method subtotal() return product.price() * quantity }
class Order     { method total()    return sum(line.subtotal() for line in lines) }
```

The work is spread along the data: each unit does the part its own data supports. Behaviour lives with the data it uses.

**Signs it is violated:** a method that calls many getters of another object (Feature Envy); data-only records whose logic lives in "manager", "helper" or "util" units; the same computation over an object's fields repeated in several callers.

**Does not apply when:** following it would drag an unrelated concern into a domain unit. An `Order` knows everything needed to save itself, but giving it SQL destroys cohesion and couples the domain to storage. Use Pure Fabrication (a repository) instead.

## 2. Creator

**Problem:** who should be responsible for creating a new instance of A?
**Solution:** assign creation to B when one or more of these hold (more is better):

- B contains or aggregates A.
- B records A.
- B closely uses A.
- B has the data needed to initialise A.

```
class Order
  field lines: List<LineItem>
  method addLine(product: Product, quantity: Int)
    lines.add(new LineItem(product, quantity))      // Order contains LineItem and has its initial data
```

Creation then adds no new coupling: B already depends on A.

**Signs it is violated:** callers build a part and then hand it to the whole (`order.lines.add(new LineItem(...))`); an unrelated unit constructs objects only to pass them on; construction details of one type repeated across the codebase.

**Does not apply when:** creation is complex (conditional choice of type, pooling, many steps, external configuration). Delegate to a dedicated creator: a factory or builder, which is a Pure Fabrication. Also when the object is a dependency that should be supplied from outside for testability or variation: receive it as a parameter.

## 3. Controller

**Problem:** which unit, beyond the user interface or transport layer, first receives and coordinates a system operation?
**Solution:** a non-UI unit that represents either the whole system or subsystem (a facade controller) or one use-case scenario (a use-case controller). It receives the request, delegates the work to domain units, and returns the result.

```
// transport layer: translates only
method onHttpPost(request)
  result = checkout.placeOrder(request.cartId, request.paymentToken)
  return toResponse(result)

// controller: coordinates, owns no business rules
class Checkout
  method placeOrder(cartId, paymentToken): OrderConfirmation
    cart = carts.find(cartId)
    order = Order.fromCart(cart)             // rule lives in the domain
    payments.charge(order.total(), paymentToken)
    orders.save(order)
    return OrderConfirmation.of(order)
```

A controller **delegates**. It decides the sequence of steps and who does each; it does not do the work itself.

**Choose:** one facade controller when operations are few; one controller per use case (or per cohesive group of use cases) when they are many.

**Signs it is violated:**
- *Logic in the UI or transport:* handlers, views, route functions or message consumers that contain business rules. The rule cannot be reused from another entry point or tested without the framework.
- *Bloated controller:* one controller receiving every operation and doing the work itself, with many fields and long methods. Split by use case and push rules down to domain units (Information Expert).

## 4. Low Coupling

**Problem:** how to reduce the impact of change and support reuse?
**Solution:** assign responsibilities so that unnecessary coupling stays low. Use this to choose between alternatives.

Coupling is how strongly one unit knows about, relies on or is connected to another. Forms, from weaker to stronger: calls a method of; holds a reference to; creates; implements the interface of; inherits from; reaches into the internals of.

```
// higher coupling: Register must know Payment only to pass it on
class Register
  method makePayment(amount)
    payment = new Payment(amount)
    sale.addPayment(payment)

// lower coupling: Sale already knows Payment; Register does not need to
class Register
  method makePayment(amount) sale.makePayment(amount)
class Sale
  method makePayment(amount) payments.add(new Payment(amount))
```

**What matters is coupling to things that change.** Depending on stable, widely used elements (the standard library, core value types) is harmless. Depending on volatile ones (a vendor SDK, another team's internals, a UI framework, a schema in flux) is the risk.

**Signs it is high:** a change in one unit forces changes in many; a unit cannot be understood or tested alone; long chains of navigation (`a.b().c().d()`); two units that reference each other; a unit importing from many unrelated areas.

**Limit:** zero coupling is not the goal. Units must collaborate, and a system of units that know nothing of each other does nothing. One unit that does everything has low coupling and no cohesion.

## 5. High Cohesion

**Problem:** how to keep units focused, understandable and manageable?
**Solution:** assign responsibilities so that the things a unit does are strongly related. Use this to choose between alternatives.

```
// low cohesion
class UserManager
  method register(user)
  method renderProfilePage(user)
  method sendNewsletter()
  method resizeAvatar(image)

// high cohesion: each unit has one area
class Registration   { method register(user) }
class ProfileView    { method render(user) }
class Newsletter     { method send() }
class AvatarImages   { method resize(image) }
```

**Signs it is low:** a unit name with "Manager", "Helper", "Utils", "Common", "Misc"; methods that use disjoint subsets of the fields; a unit that is hard to name; a unit that changes for unrelated reasons; a unit too large to hold in mind.

**Balance with Low Coupling:** splitting raises cohesion and adds connections; merging removes connections and lowers cohesion. Aim for units where what changes together is together, and what changes separately is apart.

## 6. Polymorphism

**Problem:** how to handle alternatives based on type, and how to make components pluggable?
**Solution:** when behaviour varies by type, assign the behaviour to the types that vary, through a shared operation. Do not test for the type and branch.

```
// branching on type
method taxFor(sale, region)
  if region == "A": return callVendorOneTaxApi(sale)
  if region == "B": return localTaxTable.lookup(sale)

// polymorphic operation
interface TaxCalculator { method taxFor(sale): Money }
class VendorOneTax implements TaxCalculator ...
class LocalTableTax implements TaxCalculator ...
```

Forms: implementations of an interface, subtypes, functions selected from a table, variants of a tagged union handled by an exhaustive match. All qualify; the point is that adding a variant does not mean hunting for conditionals.

**Signs it is missing:** the same `switch` or `if` chain on a kind in several places; `instanceof`/type-tag checks in client code.

**Do not over-apply:** when the variation is speculative, or there is a single small conditional in one place, the conditional is simpler.

## 7. Pure Fabrication

**Problem:** which unit takes a responsibility when placing it on a domain concept (as Information Expert suggests) would hurt cohesion or coupling?
**Solution:** invent a unit that represents no domain concept and give it a cohesive set of responsibilities. It exists for the design's sake.

```
// Expert alone would make Sale persist itself: domain now coupled to storage
class Sale
  method save() sql.execute("INSERT ...")

// fabricated unit: not a domain concept, highly cohesive, reusable
class SaleRepository
  method save(sale: Sale)
  method find(id): Sale
```

Typical fabrications: repository, factory, service, mapper, gateway, event publisher, scheduler, formatter, policy object, adapters and most design-pattern roles.

**Signs it is needed:** a domain unit that imports infrastructure; a domain unit accumulating technical methods (serialize, persist, render, log).

**Do not over-apply:** fabrications are a tool for technical and cross-cutting work. When *business rules* migrate into fabricated "services" and domain units shrink to data holders, Information Expert has been abandoned. Ask first whether a domain unit is the expert; fabricate only when it should not carry the work.

## 8. Indirection

**Problem:** where to assign a responsibility to avoid direct coupling between two or more units, so that each can change or be reused independently?
**Solution:** assign it to an intermediate unit that mediates between them.

```
// direct: domain talks to a vendor
class Sale
  method tax() return vendorTaxSdk.compute(toVendorFormat(this))

// indirect: an intermediary absorbs the vendor's shape
interface TaxService { method taxFor(sale): Money }
class VendorTaxAdapter implements TaxService
  method taxFor(sale) return toMoney(vendorTaxSdk.compute(toVendorFormat(sale)))
```

Forms: adapter, facade, mediator, controller, proxy, message queue or event bus, repository, dependency-injection wiring.

**Cost:** each layer of indirection is another place to look and another hop at runtime. Add one when the two sides must vary independently or one side is not yours. A chain of pass-through layers that add nothing is the Middle Man smell: remove them.

## 9. Protected Variations

**Problem:** how to design units so that variation or instability in one does not have an undesirable effect on others?
**Solution:** identify the points of predicted variation or instability, and assign responsibilities to create a stable interface around them.

```
// unstable point exposed: every caller knows the storage format
config = parseJson(readFile("/etc/app.json"))
timeout = config["net"]["timeoutMs"]

// stable interface around it
interface Settings { method networkTimeout(): Duration }
class FileSettings implements Settings ...
class EnvironmentSettings implements Settings ...
```

This is the principle behind the others: Polymorphism, Indirection and Pure Fabrication are ways to achieve it, and so are encapsulation, interfaces, data-driven configuration, standard protocols, and the rule "talk only to your immediate collaborators" (do not navigate through an object's internals).

**Two kinds of points:**
- *Variation point:* variation that exists now or is required (two tax providers today). Protect it.
- *Evolution point:* variation someone guesses may come. Protecting it is speculation. Do it only when the cost is low and the likelihood is real; otherwise write the simple code and protect the point when the variation arrives.

**Signs it is missing:** a third-party type or wire format used throughout the codebase; one vendor or schema change rippling through many units; callers that depend on the internal structure of what they call.

## Choosing between principles

| Situation | Apply |
| --- | --- |
| New computation over existing data | Information Expert |
| Expert would need infrastructure or an unrelated concern | Pure Fabrication |
| New object must be made | Creator; a fabricated factory if creation is complex |
| Request arrives from UI, network, queue, timer | Controller |
| Controller is growing business rules | Information Expert: push them down |
| Same type check in several places | Polymorphism |
| Two units should not know each other | Indirection |
| Dependency is external or known to change | Protected Variations (usually by Indirection + Polymorphism) |
| Two valid homes for a responsibility | The one with lower coupling and higher cohesion |

## Review output format

```
| Location | Principle | Evidence | Proposal |
| --- | --- | --- | --- |
| api/checkout-handler:30-95 | Controller | discount and stock rules inside the HTTP handler | move coordination to a Checkout use case; rules to Order and Inventory |
| billing/InvoiceHelper | Information Expert | computes totals from Invoice getters | move total(), taxTotal() to Invoice |
| reports/* (14 files) | Protected Variations | vendor SDK types in signatures | one ReportingGateway interface; adapter owns the SDK |
```

After the table, list the placements you examined and found sound.

## Pragmatism

- These are aids for judgement, not rules to satisfy. Name the change that the better placement makes cheaper; if you cannot, leave the code.
- Prefer moving a responsibility to an existing unit over creating a new one.
- Do not add Indirection, Polymorphism or Protected Variations for variation that does not exist.
- In small programs and scripts, a few misplaced responsibilities cost less than the structure needed to fix them.
