# Simplifying calls

Make the interface of a unit easier to understand and to use.

## Rename Method

**Problem:** the name does not explain what the function does.
**Solution:** rename it.

```
customer.getinvcdtlmt()   →   customer.invoiceableCreditLimit()
```

**Steps for a published interface:** create the new function with the body; make the old one delegate to it and mark it deprecated; migrate callers; remove the old one when none remain.
**Test for a name:** write the comment you would put above the function, then turn the comment into the name.

## Add Parameter

**Problem:** a function lacks data it needs.
**Solution:** add a parameter to pass it.

**Watch out:** first check the alternatives: can the function ask an object it already has (Replace Parameter with Method Call)? Do several parameters now come from one object (Preserve Whole Object, Introduce Parameter Object)? A growing list is a smell.

## Remove Parameter

**Problem:** a parameter is not used in the body.
**Solution:** remove it.

**Watch out:** check all implementations of a polymorphic method first; another variant may use it. Published interface: add the new signature, deprecate the old.

## Separate Query from Modifier

**Problem:** a function returns a value and also changes observable state.
**Solution:** split it into a query (returns, no side effects) and a modifier (changes, returns nothing).

```
// before
method getTotalOutstandingAndSetReadyForSummaries(): Money

// after
method totalOutstanding(): Money
method setReadyForSummaries()
```

**Why:** a query can be called any number of times, in any order, in tests and conditions, without fear.
**Exception:** internal caching that callers cannot observe is not a side effect.

## Parameterize Method

**Problem:** several functions do the same thing with different built-in values.
**Solution:** one function with a parameter for the value.

```
// before
method fivePercentRaise()
method tenPercentRaise()

// after
method raise(percentage: Number)
```

## Replace Parameter with Explicit Methods

**Problem:** a function runs different code depending on a parameter value (a flag or enum).
**Solution:** one function per value.

```
// before
method setValue(name: String, value: Int)
  if name == "height": height = value; return
  if name == "width":  width = value; return

// after
method setHeight(value: Int)
method setWidth(value: Int)
```

**Watch out:** the inverse of Parameterize Method. Parameterize when the value is *data* used by one algorithm; split when the value *selects* between algorithms. Do not split when callers pass a computed value rather than a literal.

## Preserve Whole Object

**Problem:** you take several values out of an object and pass them as separate parameters.
**Solution:** pass the object.

```
// before
low = daysTempRange.low
high = daysTempRange.high
ok = plan.withinRange(low, high)

// after
ok = plan.withinRange(daysTempRange)
```

**Watch out:** this makes the callee depend on the whole object's type. If that dependency is unwanted (the callee is more general), keep the values or pass a narrow interface. If the callee uses many values of the object, it may belong on that object: Move Method.

## Replace Parameter with Method Call

**Problem:** the caller computes a value and passes it, but the callee could obtain it itself.
**Solution:** remove the parameter; the callee calls for the value.

```
// before
basePrice = quantity * itemPrice
discountLevel = getDiscountLevel()
finalPrice = discountedPrice(basePrice, discountLevel)

// after
finalPrice = discountedPrice(basePrice)     // calls getDiscountLevel() inside
```

**Watch out:** only when the value does not depend on the caller's parameters and obtaining it adds no new dependency to the callee.

## Introduce Parameter Object

**Problem:** the same group of parameters appears in several signatures.
**Solution:** replace the group with an object.

```
// before
method amountInvoicedIn(start: Date, end: Date)
method amountReceivedIn(start: Date, end: Date)
method amountOverdueIn(start: Date, end: Date)

// after
method amountInvoicedIn(range: DateRange)
method amountReceivedIn(range: DateRange)
method amountOverdueIn(range: DateRange)
```

**Steps:** create an immutable class for the group; add it as a parameter alongside the old ones; move callers one parameter at a time; remove the old parameters. Then look for behaviour that operates on the group (`contains`, `overlaps`) and Move Method it into the new class. That is where the real gain is.

## Remove Setting Method

**Problem:** a field should be set at creation and never changed, but a setter exists.
**Solution:** remove the setter; set the field in the constructor.

## Hide Method

**Problem:** a method is not used by other classes (or only within its hierarchy).
**Solution:** make it private (or protected).

Check regularly after other refactorings: a richer interface often makes earlier accessors unnecessary outside.

## Replace Constructor with Factory Method

**Problem:** creating the object needs more than setting fields: choosing a subtype, returning an existing instance, or a name that explains the variant.
**Solution:** a named creation function; make the constructor non-public.

```
// before
employee = new Employee(ENGINEER)

// after
employee = Employee.create(ENGINEER)     // may return Engineer, Manager, a cached instance...
employee = Employee.engineer()           // or named variants
```

## Replace Error Code with Exception

**Problem:** a function returns a special value to signal an error.
**Solution:** signal the failure through the language's error mechanism.

```
// before
method withdraw(amount): Int
  if amount > balance: return -1
  balance -= amount
  return 0

// after
method withdraw(amount)
  if amount > balance: fail InsufficientFunds
  balance -= amount
```

**Language note:** "exception" here means whatever the language uses for failures callers cannot ignore: exceptions, result/either types, error return values that the compiler forces you to check. The point is that failure is separate from a normal result and cannot be mistaken for one. Follow the idiom of the language in use.

## Replace Exception with Test

**Problem:** an error is raised for a condition the caller could have checked first.
**Solution:** check first.

```
// before
method valueForPeriod(n: Int): Number
  try: return values[n]
  on IndexOutOfBounds: return 0

// after
method valueForPeriod(n: Int): Number
  if n >= values.length: return 0
  return values[n]
```

**Rule:** failures are for unexpected situations. An expected, ordinary case gets a conditional.
