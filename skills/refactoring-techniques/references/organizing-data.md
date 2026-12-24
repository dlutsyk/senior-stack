# Organizing data

Replace primitives, loose collections and exposed fields with units that own their rules.

## Self Encapsulate Field

**Problem:** code inside a class reads and writes a field directly, and you need a point of control (lazy init, validation, override in a variant).
**Solution:** create accessor functions and use only them, even inside the class.

```
// before
method inRange(x): Bool
  return x >= low and x <= high

// after
method inRange(x): Bool
  return x >= getLow() and x <= getHigh()
```

**Watch out:** skip it when direct access causes no problem. It is a preparation step, not a goal.

## Replace Data Value with Object

**Problem:** a primitive field has grown its own behaviour or associated data.
**Solution:** create a class for it, move the value and the behaviour there, store the object in the field.

```
// before
class Order
  field customer: String

// after
class Order
  field customer: Customer

class Customer
  field name: String
```

**Steps:** create the class with the value and a getter; change the field type; update accessors in the owner to go through the object; move related logic in with Move Method. The result is a value object: immutable, compared by content. If the same real-world thing must be shared, continue with Change Value to Reference.

## Change Value to Reference

**Problem:** many identical instances represent one real-world entity, and a change must be seen everywhere.
**Solution:** keep one instance per entity and hand out references to it.

```
// before
order.customer = new Customer("Acme")     // each order holds its own copy

// after
order.customer = customerRegistry.get("Acme")   // one shared instance
```

**Steps:** Replace Constructor with Factory Method; decide who owns the lookup (a registry, repository or the parent object); make the factory return the existing instance.

## Change Reference to Value

**Problem:** a reference object is small, rarely changes, and managing its lifecycle is a burden.
**Solution:** make it an immutable value object compared by content.

**Steps:** make it immutable (Remove Setting Method); implement content equality (and hashing where the language needs it); drop the factory/registry if nothing else needs it.

## Replace Array with Object

**Problem:** an array, tuple or untyped map holds elements that mean different things.
**Solution:** replace it with an object that has a named field for each element.

```
// before
row = ["Liverpool", 15]
name = row[0]; wins = row[1]

// after
row = new Performance(name: "Liverpool", wins: 15)
```

## Duplicate Observed Data

**Problem:** domain data is stored inside presentation classes, so logic cannot be reused or tested without the UI.
**Solution:** move the data to a domain class and keep the two in sync through change notification.

```
// before
class IntervalWindow
  field startInput, endInput, lengthInput
  method onStartChanged(): lengthInput.value = endInput.value - startInput.value

// after
class Interval                       // domain, publishes changes
  field start, end
  method length() return end - start

class IntervalWindow                 // subscribes, renders
  field interval: Interval
  method onIntervalChanged(): render(interval)
```

Any one-way data flow or reactive store already provides this shape: keep state outside the view and derive the view from it.

## Change Unidirectional Association to Bidirectional

**Problem:** two classes need each other's features but the link goes only one way.
**Solution:** add the back reference and make one side responsible for updating both.

**Rule:** exactly one class controls the association. In one-to-many, the "one" side controls it; the other side's setter delegates to the controller.

## Change Bidirectional Association to Unidirectional

**Problem:** a two-way link exists but one side no longer uses the other.
**Solution:** remove the unused direction.

**Why:** two-way links are harder to keep consistent, create cycles and tie the classes' lifetimes together. Where the removed side still needs the object occasionally, pass it as a parameter or look it up.

## Replace Magic Number with Symbolic Constant

**Problem:** a literal with a particular meaning appears in code.
**Solution:** give it a named constant.

```
// before
return mass * 9.81 * height

// after
GRAVITATIONAL_ACCELERATION = 9.81
return mass * GRAVITATIONAL_ACCELERATION * height
```

**Watch out:** not every literal is magic (`0`, `1`, an index in an obvious loop). If the constant is a type code, use Replace Type Code with Class instead.

## Encapsulate Field

**Problem:** a field is public.
**Solution:** make it private and provide accessors.

**Next:** once access goes through one point, look at what clients do with the value and move that behaviour into the class. A class of only accessors is a Data Class.

## Encapsulate Collection

**Problem:** a getter returns a mutable collection and a setter replaces it wholesale, so clients change the owner's state behind its back.
**Solution:** return a read-only view or copy, and provide `add`/`remove` operations on the owner.

```
// before
person.courses().add(course)

// after
person.addCourse(course)
method courses(): ReadOnlyList<Course>
```

## Replace Type Code with Class

**Problem:** a field holds a type code (number or string) that does **not** affect behaviour, and nothing stops invalid values.
**Solution:** replace the primitive with a dedicated type whose instances are the allowed values.

```
// before
class Person
  const O = 0; const A = 1; const B = 2
  field bloodGroup: Int

// after
class BloodGroup
  static O, A, B        // the only instances
class Person
  field bloodGroup: BloodGroup
```

A language enum or union of literals is this technique built in. Use it.

## Replace Type Code with Subclasses

**Problem:** an immutable type code directly affects behaviour (conditionals branch on it).
**Solution:** create a subclass per code value and move the variant behaviour there.

```
// before
class Employee
  field type: Int      // ENGINEER, SALESMAN, MANAGER

// after
class Employee (abstract)
class Engineer extends Employee
class Salesman extends Employee
class Manager extends Employee
```

**Steps:** Self Encapsulate the type code; Replace Constructor with Factory Method; create a subclass per value overriding the type getter; remove the field; then Replace Conditional with Polymorphism and Push Down Method/Field.
**Not applicable when:** the code changes during the object's life, or the class is already subclassed on another axis. Use State/Strategy.

## Replace Type Code with State/Strategy

**Problem:** a type code affects behaviour but subclassing the host is impossible (the code changes at runtime, or the host already has subclasses).
**Solution:** move the type code into a separate object with one subclass per value; the host holds a reference and delegates.

```
// after
class Employee
  field type: EmployeeType
  method payAmount() return type.payAmount(this)

interface EmployeeType
class EngineerType implements EmployeeType
class ManagerType implements EmployeeType
```

**State or Strategy:** Strategy when the object selects an algorithm; State when the value represents a condition the object moves through and the variants may trigger transitions.

## Replace Subclass with Fields

**Problem:** subclasses differ only in methods that return constants.
**Solution:** replace those methods with fields in the parent and delete the subclasses.

```
// before
class Male extends Person:   method code() return "M"
class Female extends Person: method code() return "F"

// after
class Person
  field code: String
```

**Steps:** Replace Constructor with Factory Method on the subclasses; add the fields to the parent with a constructor that sets them; have the factories call it; inline the subclass methods; delete the subclasses.
