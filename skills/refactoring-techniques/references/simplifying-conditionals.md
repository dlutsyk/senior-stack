# Simplifying conditionals

Conditional logic grows more tangled over time than any other code. These techniques make the intent of each branch visible.

## Decompose Conditional

**Problem:** a complex `if / else` where the condition and the branches hide *why*.
**Solution:** extract the condition and each branch into named functions.

```
// before
if date.before(SUMMER_START) or date.after(SUMMER_END):
  charge = quantity * winterRate + winterServiceCharge
else:
  charge = quantity * summerRate

// after
if isSummer(date): charge = summerCharge(quantity)
else:              charge = winterCharge(quantity)
```

## Consolidate Conditional Expression

**Problem:** several conditionals lead to the same result or action.
**Solution:** combine them into one expression, then extract it into a named function.

```
// before
if seniority < 2: return 0
if monthsDisabled > 12: return 0
if isPartTime: return 0

// after
if isNotEligibleForDisability(): return 0
```

**Watch out:** only when the checks are really one rule. Independent checks that happen to share a result stay separate. No side effects in any operand.

## Consolidate Duplicate Conditional Fragments

**Problem:** identical code sits in every branch.
**Solution:** move it outside the conditional.

```
// before
if isSpecialDeal():
  total = price * 0.95
  send()
else:
  total = price * 0.98
  send()

// after
if isSpecialDeal(): total = price * 0.95
else:               total = price * 0.98
send()
```

Common code at the start moves before the conditional, at the end after it, in the middle only if moving it does not change the outcome.

## Remove Control Flag

**Problem:** a boolean variable acts as a control flag for a loop or a sequence of checks.
**Solution:** use `break`, `continue` or `return` instead.

```
// before
found = false
for p in people:
  if not found:
    if p == "Don": sendAlert(); found = true

// after
for p in people:
  if p == "Don": sendAlert(); break
```

Often cleaner: Extract Method on the loop and `return` from it.

## Replace Nested Conditional with Guard Clauses

**Problem:** nested conditionals make the normal path of execution hard to see.
**Solution:** handle each special case with an early return at the top; leave the main path flat.

```
// before
method payAmount(): Money
  if isDead: result = deadAmount()
  else:
    if isSeparated: result = separatedAmount()
    else:
      if isRetired: result = retiredAmount()
      else: result = normalPayAmount()
  return result

// after
method payAmount(): Money
  if isDead: return deadAmount()
  if isSeparated: return separatedAmount()
  if isRetired: return retiredAmount()
  return normalPayAmount()
```

**Distinction:** `if / else` says both branches are equally normal. A guard clause says "this is rare; deal with it and leave".

## Replace Conditional with Polymorphism

**Problem:** a conditional chooses behaviour by object type or a type-like property.
**Solution:** create a variant per branch with a shared method; each variant holds its branch; the call replaces the conditional.

```
// before
class Bird
  method speed(): Number
    switch type:
      EUROPEAN:      return baseSpeed()
      AFRICAN:       return baseSpeed() - loadFactor() * coconuts
      NORWEGIAN_BLUE: return isNailed ? 0 : baseSpeed(voltage)

// after
abstract class Bird
  abstract method speed(): Number
class European extends Bird:      method speed() return baseSpeed()
class African extends Bird:       method speed() return baseSpeed() - loadFactor() * coconuts
class NorwegianBlue extends Bird: method speed() return isNailed ? 0 : baseSpeed(voltage)
```

**Steps**
1. Get the hierarchy first: Replace Type Code with Subclasses or with State/Strategy.
2. If the conditional is part of a longer function, Extract Method it.
3. For each branch: create the override in the matching variant, copy the branch body, test, remove the branch.
4. When all branches are gone, make the base method abstract.

**Non-OO form:** a table from key to function (`handlers[type](args)`). Same result, no hierarchy.
**Watch out:** worth it when the same switch appears in several places or new variants are expected. A single small switch is fine as it is.

## Introduce Null Object

**Problem:** many callers check the same object for null before using it.
**Solution:** return an object of the same interface that implements the "nothing" behaviour.

```
// before
if customer == null: plan = BillingPlan.basic()
else:                plan = customer.plan()

// after
class NullCustomer implements Customer
  method plan() return BillingPlan.basic()
  method name() return "occupant"
plan = customer.plan()
```

**Watch out:** only when the absent case has sensible default behaviour that most callers share. If absence must be handled differently per caller, use an explicit optional/maybe type instead, and never let a null object hide an error.

## Introduce Assertion

**Problem:** a section of code works only if some condition holds, and that assumption is implicit or sits in a comment.
**Solution:** state the assumption with an assertion.

```
// before
method expenseLimit(): Money
  // should have either expense limit or a primary project
  return expenseLimit != NULL_EXPENSE ? expenseLimit : primaryProject.memberExpenseLimit()

// after
method expenseLimit(): Money
  assert(expenseLimit != NULL_EXPENSE or primaryProject != null)
  return ...
```

**Rule:** an assertion documents a condition that is *always* true if the program is correct. It is not input validation: removing every assertion must not change behaviour. Conditions that can fail at runtime get real error handling.
