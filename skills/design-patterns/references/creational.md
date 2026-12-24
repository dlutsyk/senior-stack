# Creational patterns

Ways to create objects that keep the creating code independent of concrete types.

## Factory Method

**Intent:** define an operation for creating an object, and let variants decide which concrete type is created.

**Reach for it when**
- Code works with a product through an interface and should not know which implementation it gets.
- New product types are expected and must not require editing existing code.
- Creation needs reuse or caching instead of always making a new object.

**Shape**

```
interface Transport
  method deliver(cargo)

class Truck implements Transport ...
class Ship implements Transport ...

abstract class Logistics
  abstract method createTransport(): Transport      // the factory method
  method planDelivery(cargo)
    transport = createTransport()
    transport.deliver(cargo)

class RoadLogistics extends Logistics
  method createTransport() return new Truck()
class SeaLogistics extends Logistics
  method createTransport() return new Ship()
```

Smallest form: a function `createTransport(kind): Transport` with a lookup table. Use it when there is no creator hierarchy to hang the method on.

**Skip it when:** there is one product type; a direct constructor call is clear and nothing varies.

**Relatives:** often grows into Abstract Factory, Builder or Prototype. Is a specialisation of Template Method (a step that creates).

## Abstract Factory

**Intent:** create families of related objects without naming their concrete types, guaranteeing that objects from one family are used together.

**Reach for it when**
- Products come in variants (themes, platforms, vendors, environments) and mixing variants is a bug.
- A class has several factory methods that blur its main responsibility.

**Shape**

```
interface Button;   interface Checkbox

interface WidgetFactory
  method createButton(): Button
  method createCheckbox(): Checkbox

class LightFactory implements WidgetFactory
  method createButton() return new LightButton()
  method createCheckbox() return new LightCheckbox()
class DarkFactory implements WidgetFactory ...

class Form
  constructor(factory: WidgetFactory)
  method render()
    ok = factory.createButton()
    agree = factory.createCheckbox()
```

The concrete factory is chosen once, at the composition root, from configuration.

**Skip it when:** there is one family; or products are unrelated and never need to match. Adding a new *product kind* means changing every factory: if kinds change often, this is the wrong tool.

**Relatives:** factories are often Singletons; methods are Factory Methods or use Prototype. Facade-like alternative when only creation needs hiding.

## Builder

**Intent:** construct a complex object step by step; the same construction process can produce different representations.

**Reach for it when**
- A constructor has many parameters, most optional (the "telescoping constructor").
- Construction has ordered steps, or parts depend on earlier parts.
- The same steps must produce different results (a document as text, as HTML, as a summary).
- An object must be valid and immutable once built, but needs gradual assembly.

**Shape**

```
class HttpRequestBuilder
  method url(u): this
  method header(k, v): this
  method timeout(ms): this
  method body(b): this
  method build(): HttpRequest       // validates, returns immutable product

request = new HttpRequestBuilder()
  .url("/orders").header("Accept", "json").timeout(500).build()

// optional: a director that knows recipes
class RequestDirector
  method jsonPost(builder, url, payload): HttpRequest
    return builder.url(url).header("Content-Type", "json").body(payload).build()
```

**Skip it when:** the object has a handful of fields; named/default parameters or an options record already solve it.

**Relatives:** builds Composite trees well. Abstract Factory returns products at once; Builder returns after the last step.

## Prototype

**Intent:** create new objects by copying an existing one, without depending on its concrete type.

**Reach for it when**
- Code receives objects through an interface and must duplicate them.
- Objects are expensive to configure and many differ only slightly from a few presets.
- Subclasses exist only to hold different initial configuration.

**Shape**

```
interface Shape
  method clone(): Shape

class Circle implements Shape
  field x, y, radius, style
  method clone() return new Circle(copy of this)     // the object copies its own private state

registry = { "warning-badge": preconfiguredCircle, ... }
badge = registry["warning-badge"].clone()
```

**Decide explicitly:** shallow or deep copy for each nested object; how cycles are handled.

**Skip it when:** objects are cheap to build from parameters, or the language's copy facilities already do the job.

**Relatives:** alternative to subclass-heavy Factory Method. Simplifies saving Command history and Memento when state is simple.

## Singleton

**Intent:** ensure a class has one instance and provide a global access point to it.

**Reach for it when:** there is a genuine single shared resource per process (a connection pool, a logger sink, a hardware handle) *and* controlling its creation in one place is required.

**Shape**

```
class Database
  private static instance: Database
  private constructor()
  static method getInstance(): Database
    if instance == null: instance = new Database()      // must be thread-safe where threads exist
    return instance
```

**Skip it when (most of the time):**
- The real motive is avoiding passing a parameter. Create one instance at the composition root and pass it in. Same single instance, explicit dependencies.
- The code must be unit-tested: global state hides dependencies and leaks between tests.
- The "one" is an assumption that may change (one database, one tenant, one window).

It solves two problems at once (instance count and global access), which is its design flaw. Prefer solving only the first.

**Relatives:** Facade, Abstract Factory, Builder objects are often single-instance: achieve that through wiring, not through a static accessor.
