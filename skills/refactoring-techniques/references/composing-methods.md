# Composing methods

Most trouble starts with functions that are too long. These techniques shape the inside of a function.

## Extract Method

**Problem:** a fragment of code can be grouped together.
**Solution:** move it to a new function named after *what it does*, and call it.

```
// before
method printOwing()
  printBanner()
  print("name: " + name)
  print("amount: " + outstanding())

// after
method printOwing()
  printBanner()
  printDetails()

method printDetails()
  print("name: " + name)
  print("amount: " + outstanding())
```

**Steps**
1. Create the new function. Name it by intent, not by mechanism.
2. Copy the fragment into it.
3. Locals read by the fragment become parameters. A local modified by the fragment and used afterwards becomes the return value. More than one such local: apply Split Temporary Variable or Replace Temp with Query first.
4. Replace the fragment with the call. Test.

**Watch out:** if no good name exists, the fragment is not one idea. Extract a different slice.

## Inline Method

**Problem:** a function body is as obvious as its name, or a layer of trivial delegations hides the flow.
**Solution:** replace calls with the body and delete the function.

```
// before
method rating(): Int
  return moreThanFiveLateDeliveries() ? 2 : 1
method moreThanFiveLateDeliveries(): Bool
  return lateDeliveries > 5

// after
method rating(): Int
  return lateDeliveries > 5 ? 2 : 1
```

**Watch out:** do not inline a function that is overridden in a subtype or used as a seam for tests.

## Extract Variable

**Problem:** an expression is hard to understand.
**Solution:** put parts of it into well-named local constants.

```
// before
if platform.contains("MAC") and browser.contains("IE") and wasInitialized() and resize > 0: ...

// after
isMac = platform.contains("MAC")
isIE = browser.contains("IE")
wasResized = resize > 0
if isMac and isIE and wasInitialized() and wasResized: ...
```

**Watch out:** if the named part is useful outside this function, prefer Extract Method.

## Inline Temp

**Problem:** a temporary holds the result of a simple expression, is assigned once, and blocks another refactoring.
**Solution:** replace its uses with the expression.

```
// before
basePrice = order.basePrice()
return basePrice > 1000

// after
return order.basePrice() > 1000
```

**Watch out:** keep the temp if the expression is expensive and used several times, or if the name adds meaning.

## Replace Temp with Query

**Problem:** a local variable stores the result of an expression for later use, which makes extraction harder.
**Solution:** move the expression into a function and call it instead of the variable.

```
// before
method price(): Money
  basePrice = quantity * itemPrice
  if basePrice > 1000: return basePrice * 0.95
  return basePrice * 0.98

// after
method price(): Money
  if basePrice() > 1000: return basePrice() * 0.95
  return basePrice() * 0.98

method basePrice(): Money
  return quantity * itemPrice
```

**Steps**
1. Make sure the variable is assigned exactly once (otherwise Split Temporary Variable).
2. Extract the right-hand side into a query with no side effects (otherwise Separate Query from Modifier).
3. Replace uses with the call, remove the variable. Test.

**Watch out:** measure before worrying about the repeated call. Cache only when a profile says so.

## Split Temporary Variable

**Problem:** one local variable is assigned several times for unrelated purposes (and is not a loop counter or accumulator).
**Solution:** one variable per purpose, each assigned once.

```
// before
temp = 2 * (height + width)
print(temp)
temp = height * width
print(temp)

// after
perimeter = 2 * (height + width)
print(perimeter)
area = height * width
print(area)
```

## Remove Assignments to Parameters

**Problem:** a value is assigned to a parameter inside the body.
**Solution:** use a local variable instead.

```
// before
method discount(inputVal: Int, quantity: Int): Int
  if inputVal > 50: inputVal = inputVal - 2
  ...

// after
method discount(inputVal: Int, quantity: Int): Int
  result = inputVal
  if inputVal > 50: result = result - 2
  ...
```

**Why:** a parameter then always means "what the caller passed". Mutating an object passed by reference is a different matter: that changes caller-visible state and should be an explicit, named operation.

## Replace Method with Method Object

**Problem:** a long function whose local variables are so intertwined that Extract Method cannot be applied.
**Solution:** turn the function into its own class: locals become fields, the body becomes one method, and then extraction inside the class is easy.

```
// before
class Order
  method price(): Money
    primaryBase = ...
    secondaryBase = ...
    tertiary = ...
    // long computation using all three

// after
class Order
  method price(): Money
    return new PriceCalculator(this).compute()

class PriceCalculator
  field order, primaryBase, secondaryBase, tertiary
  method compute(): Money
    // same body; now Extract Method freely, no parameters needed
```

**Steps**
1. Create the class with a field for the source object and one per local and parameter.
2. Constructor takes the source object and the original parameters.
3. Move the body into `compute()`, replacing locals with fields.
4. Replace the original body with construction and call. Test. Then decompose `compute()`.

**Watch out:** adds a class. Use only when plain extraction truly fails.

## Substitute Algorithm

**Problem:** an algorithm is convoluted and a simpler one produces the same result.
**Solution:** replace the body.

```
// before
method foundPerson(people: List<String>): String
  for p in people:
    if p == "Don": return "Don"
    if p == "John": return "John"
    if p == "Kent": return "Kent"
  return ""

// after
method foundPerson(people: List<String>): String
  candidates = ["Don", "John", "Kent"]
  return firstOf(people where candidates.contains(p)) or ""
```

**Steps:** simplify the old function as far as possible first, write the new algorithm, run both against the same tests and compare results case by case before deleting the old one.
