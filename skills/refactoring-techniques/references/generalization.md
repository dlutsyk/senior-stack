# Dealing with generalization

Move behaviour up and down a hierarchy, create or remove hierarchy levels, and switch between inheritance and delegation.

Where the language has no class inheritance, read "superclass" as a shared interface plus shared helper, and "subclass" as one implementation of it. The questions (what is common, what varies, who owns it) stay the same.

## Pull Up Field

**Problem:** two subclasses have the same field.
**Solution:** move it to the superclass.

Check that the fields are used the same way; rename them to one name first.

## Pull Up Method

**Problem:** subclasses have methods that do the same work.
**Solution:** make them identical, then move one to the superclass and delete the others.

**Steps:** make signatures and bodies identical (Rename Method, Substitute Algorithm); if the method uses a subclass-only field, Pull Up Field first or go through an abstract accessor; if it calls a subclass-only method, declare that abstract in the parent. Bodies similar but not identical: Form Template Method.

## Pull Up Constructor Body

**Problem:** subclass constructors are mostly identical.
**Solution:** create a superclass constructor with the common part and call it from the subclasses.

```
// before
class Manager extends Employee
  constructor(name, id, grade)
    this.name = name
    this.id = id
    this.grade = grade

// after
class Manager extends Employee
  constructor(name, id, grade)
    super(name, id)
    this.grade = grade
```

Common code that must run *after* subclass-specific setup: Extract Method it and Pull Up Method, then call it at the end of each constructor.

## Push Down Method

**Problem:** behaviour in the superclass is used by only one (or a few) subclasses.
**Solution:** move it to those subclasses.

## Push Down Field

**Problem:** a field is used only in a few subclasses.
**Solution:** move it to those subclasses.

## Extract Subclass

**Problem:** a class has features used only in certain cases.
**Solution:** create a subclass for those cases and push the features down.

```
// before
class JobItem
  field unitPrice, quantity, isLabor, employee
  method totalPrice() ...

// after
class JobItem
  field unitPrice, quantity
class LaborItem extends JobItem
  field employee
  method unitPrice() return employee.rate()
```

**Watch out:** inheritance models one axis and cannot change after creation. If the variation changes at runtime or there are several axes, use Extract Class with delegation (Strategy).

## Extract Superclass

**Problem:** two classes have common fields and methods.
**Solution:** create a shared superclass and move the common members there.

```
// before
class Department: method totalAnnualCost(); method name(); method headCount()
class Employee:   method annualCost();      method name(); method id()

// after
abstract class Party
  method name()
  abstract method annualCost()
class Department extends Party
class Employee extends Party
```

**Watch out:** only when the classes are genuinely kinds of the same thing. Shared code between unrelated classes goes into a separate class both use (Extract Class).

## Extract Interface

**Problem:** several clients use the same subset of a class's interface, or two classes have part of their interfaces in common.
**Solution:** declare that subset as an interface.

```
interface Billable
  method rate(): Money
  method hasSpecialSkill(): Bool

class Employee implements Billable
```

**Why:** clients state exactly what they need, and other implementations (including test doubles) can stand in. Extracts no code, so it removes no duplication: combine with Extract Class or Extract Superclass for that.

## Collapse Hierarchy

**Problem:** a subclass and its superclass are practically the same.
**Solution:** merge them.

Decide which one disappears, Pull Up or Push Down everything into the survivor, redirect references, delete the empty class.

## Form Template Method

**Problem:** subclasses implement algorithms with the same steps in the same order, where some steps differ.
**Solution:** put the sequence in the superclass as one method; each differing step becomes an overridable method.

```
// before
class TextStatement
  method value(customer)
    result = "Rental record for " + customer.name + "\n"
    for r in customer.rentals: result += r.title + "\t" + r.charge + "\n"
    result += "Amount owed: " + customer.totalCharge
    return result
class HtmlStatement
  method value(customer)
    result = "<h1>Rentals for " + customer.name + "</h1>"
    for r in customer.rentals: result += r.title + ": " + r.charge + "<br>"
    result += "<p>You owe " + customer.totalCharge + "</p>"
    return result

// after
abstract class Statement
  method value(customer)
    result = header(customer)
    for r in customer.rentals: result += rentalLine(r)
    result += footer(customer)
    return result
  abstract header(c); abstract rentalLine(r); abstract footer(c)
class TextStatement extends Statement ...
class HtmlStatement extends Statement ...
```

**Steps:** Extract Method in each subclass until every step is either identical or completely different; Pull Up the identical ones; give the different ones the same signature (Rename Method); Pull Up the now-identical outer method; declare the differing steps abstract.
**Non-OO form:** one function that takes the varying steps as function arguments.

## Replace Inheritance with Delegation

**Problem:** a subclass uses only part of its superclass, or inheriting the parent's data and interface is wrong ("is-a" does not hold).
**Solution:** hold an instance of the former superclass in a field, delegate the needed methods to it, remove the inheritance.

```
// before
class Stack extends List
  method push(x); method pop()
  // also inherits insertAt, removeAt, sort ... all wrong for a stack

// after
class Stack
  field items: List
  method push(x) items.add(x)
  method pop()  return items.removeLast()
  method size() return items.size()
```

**Steps:** add a field of the superclass type initialised to `this`; change methods to use the field; test; remove the inheritance and assign a new instance to the field; add delegating methods for whatever clients actually call.

## Replace Delegation with Inheritance

**Problem:** a class contains many simple methods that delegate to *all* methods of one other class.
**Solution:** make it a subclass of the delegate.

**Only when:** the class uses the entire interface of the delegate, "is-a" genuinely holds, the class has no other parent, and the delegate is not shared or mutable in a way that would leak. If any condition fails, keep the delegation (or apply Remove Middle Man).
