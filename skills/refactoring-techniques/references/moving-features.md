# Moving features between units

Decide which unit owns which responsibility, and move behaviour and data accordingly.

## Move Method

**Problem:** a method uses, or is used by, another class more than the one it lives in.
**Solution:** create the method in the class it uses most; turn the original into a delegation or remove it.

```
// before
class Account
  field type: AccountType
  field daysOverdrawn: Int
  method overdraftCharge(): Money
    if type.isPremium():
      result = 10
      if daysOverdrawn > 7: result += (daysOverdrawn - 7) * 0.85
      return result
    return daysOverdrawn * 1.75

// after
class AccountType
  method overdraftCharge(daysOverdrawn: Int): Money
    ...same logic...

class Account
  method overdraftCharge(): Money
    return type.overdraftCharge(daysOverdrawn)
```

**Steps**
1. Check everything the method uses in its class. Move those too, pass them as parameters, or pass the source object.
2. Check sub- and supertypes for other declarations of the method. Overridden: moving may be impossible.
3. Declare the method in the target, adapt the body.
4. Turn the source method into a delegation. Test.
5. Decide whether to keep the delegation or redirect callers and delete it.

## Move Field

**Problem:** a field is used more by another class than by its own.
**Solution:** create the field in the target class and redirect all users.

**Steps:** encapsulate the field first (Self Encapsulate Field) so there is a single access point; create field and accessors in the target; point the source accessors at the target; test; remove the source field.

**Rule of thumb:** a field lives with the methods that use it. When applying Extract Class, move fields first, then methods.

## Extract Class

**Problem:** one class does the work of two.
**Solution:** create a new class and move the relevant fields and methods into it.

```
// before
class Person
  field name
  field officeAreaCode
  field officeNumber
  method telephoneNumber(): String
    return "(" + officeAreaCode + ") " + officeNumber

// after
class Person
  field name
  field officeTelephone: TelephoneNumber
  method telephoneNumber(): String
    return officeTelephone.formatted()

class TelephoneNumber
  field areaCode
  field number
  method formatted(): String
```

**Steps**
1. Decide how to split the responsibilities; name the new class after the split-off one.
2. Link old to new (new to old only if unavoidable).
3. Move Field one at a time, testing after each.
4. Move Method one at a time, starting from the ones called by nothing else.
5. Review both interfaces; decide whether the new class is exposed or hidden behind the old one.

## Inline Class

**Problem:** a class does almost nothing and is not expected to grow.
**Solution:** move all its features into another class and delete it.

**Steps:** in the absorbing class create the public members of the donor, delegating to it; redirect all clients; Move Method and Move Field everything across; delete the empty class.

## Hide Delegate

**Problem:** a client gets object B from object A, then calls B.
**Solution:** add a method on A that delegates to B, so the client knows only A.

```
// before
manager = john.department().manager()

// after
manager = john.manager()

class Person
  method manager(): Person
    return department.manager()
```

**Why:** changes in how A relates to B no longer reach the client.
**Watch out:** too many such methods turn A into a Middle Man.

## Remove Middle Man

**Problem:** a class has too many methods that only forward to another object.
**Solution:** expose the delegate and let clients call it directly.

```
// before
class Person
  method manager() return department.manager()
  method budget() return department.budget()
  method headcount() return department.headcount()

// after
class Person
  method department(): Department
// client: john.department().manager()
```

The right amount of hiding shifts as the system changes. Move between this and Hide Delegate as needed.

## Introduce Foreign Method

**Problem:** a class you cannot modify lacks a method you need.
**Solution:** write the method in the client class, taking an instance of the closed class as its first parameter.

```
// before
newStart = new Date(previousEnd.year(), previousEnd.month(), previousEnd.day() + 1)

// after
newStart = nextDay(previousEnd)

method nextDay(date: Date): Date
  return new Date(date.year(), date.month(), date.day() + 1)
```

**Watch out:** the method does not use anything of its host class; it is there only because it cannot be where it belongs. If you need it in more than one client, or need more than a couple, switch to Introduce Local Extension.

## Introduce Local Extension

**Problem:** a class you cannot modify lacks several methods.
**Solution:** create a new class that adds them, as a subtype of the original or as a wrapper around it.

```
// subtype form
class BusinessDate extends Date
  method nextDay(): Date
  method isWorkingDay(): Bool

// wrapper form
class BusinessDate
  field original: Date
  method nextDay(): BusinessDate
  method isWorkingDay(): Bool
  method year() return original.year()     // delegate what clients need
```

**Choose:** subtype when the original can be extended and you control creation; wrapper when it is final, created elsewhere, or mutable state must stay in one place. Languages with extension functions, mixins or traits provide this directly: use that form.
