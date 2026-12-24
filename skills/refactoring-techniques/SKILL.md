---
name: refactoring-techniques
description: Use when restructuring existing code without changing its behaviour in any language - extracting or inlining functions, moving behaviour between units, replacing primitives or type codes with objects, simplifying conditionals, cleaning up signatures, reshaping inheritance - or when a named refactoring is requested (Extract Method, Move Method, Replace Conditional with Polymorphism, Introduce Parameter Object, Replace Inheritance with Delegation and others). Language-agnostic catalog of 66 techniques with pseudocode and safe step-by-step mechanics.
disable-model-invocation: true
---

# Refactoring techniques

A catalog of small, named, behaviour-preserving transformations. Each is safe on its own; a large restructuring is a sequence of them. To decide *what* to fix, start from the `code-smells` skill. When a technique ends in a pattern (State, Strategy, Template Method, Null Object, Factory Method), the pattern is in the `design-patterns` skill.

## Procedure

1. **State the goal** in one sentence: which smell or which upcoming change motivates this.
2. **Confirm the safety net.** Tests cover the code and pass. If not, write characterization tests first: call the code with representative inputs and assert whatever it returns today.
3. **Choose one technique** from the index. Read its entry in the reference file.
4. **Apply it in the smallest steps the entry lists.** Add the new structure, switch callers over, then remove the old structure. Never both at once.
5. **Run tests.** Red: undo the step. Do not debug forward.
6. **Commit** the step on its own, separate from any behaviour change.
7. **Repeat or stop.** Stop when the motivating pain is gone.

Rules that hold for every technique:

- No behaviour change, no new feature, no bug fix inside a refactoring step. Found a bug: finish or undo the step, then fix it separately.
- Public contracts used outside the codebase (published API, wire format, stored data) cannot be renamed or reshaped freely. Keep the old form delegating to the new one and deprecate it.
- If a step needs a long explanation, it is too big. Split it.

## Pseudocode notation

```
class Name extends Parent implements Contract
  field x: Type
  method doThing(arg: Type): Result
    ...
```

"Class" is any unit that owns state and behaviour (class, module, closure, component, struct with functions). "Method" is any function. "Field" is any owned state. "Subclass" is any variant selected by type; where a language has no inheritance, read it as "an implementation of the same interface" or "a function selected from a table". Every technique has an equivalent in functional or procedural code.

## Index

### Composing methods: `references/composing-methods.md`

Shape the inside of a function.

| Technique | Use when |
| --- | --- |
| Extract Method | A fragment can be grouped and named |
| Inline Method | A body is as clear as its name |
| Extract Variable | An expression is hard to read |
| Inline Temp | A temp holds a trivial expression and gets in the way |
| Replace Temp with Query | A temp holds a computed value other code could use |
| Split Temporary Variable | One variable is reused for different things |
| Remove Assignments to Parameters | A parameter is reassigned inside the body |
| Replace Method with Method Object | A long function whose locals prevent extraction |
| Substitute Algorithm | A clearer algorithm gives the same result |

### Moving features between units: `references/moving-features.md`

Put behaviour and data where they belong.

| Technique | Use when |
| --- | --- |
| Move Method | A method uses another class more than its own |
| Move Field | A field is used more by another class |
| Extract Class | One class does the work of two |
| Inline Class | A class does almost nothing |
| Hide Delegate | A client navigates through an object to reach another |
| Remove Middle Man | A class only forwards calls |
| Introduce Foreign Method | A library class lacks one method |
| Introduce Local Extension | A library class lacks several methods |

### Organizing data: `references/organizing-data.md`

Replace primitives and loose structures with units that own their rules.

| Technique | Use when |
| --- | --- |
| Self Encapsulate Field | Direct field access inside the class blocks variation |
| Replace Data Value with Object | A primitive has grown rules or behaviour |
| Change Value to Reference | Many equal copies should be one shared instance |
| Change Reference to Value | A shared instance is small, immutable and awkward to manage |
| Replace Array with Object | Positions or keys of a collection mean different things |
| Duplicate Observed Data | Domain data is trapped in a presentation unit |
| Change Unidirectional Association to Bidirectional | Both sides need to reach each other |
| Change Bidirectional Association to Unidirectional | One side no longer needs the other |
| Replace Magic Number with Symbolic Constant | A literal has a meaning |
| Encapsulate Field | A field is public |
| Encapsulate Collection | A getter exposes a mutable collection |
| Replace Type Code with Class | A type code does not affect behaviour |
| Replace Type Code with Subclasses | A fixed type code drives behaviour |
| Replace Type Code with State/Strategy | A type code drives behaviour and changes at runtime |
| Replace Subclass with Fields | Subclasses differ only in constant values |

### Simplifying conditionals: `references/simplifying-conditionals.md`

| Technique | Use when |
| --- | --- |
| Decompose Conditional | A complex `if/else` hides its intent |
| Consolidate Conditional Expression | Several checks lead to the same result |
| Consolidate Duplicate Conditional Fragments | The same code sits in every branch |
| Remove Control Flag | A boolean variable steers a loop |
| Replace Nested Conditional with Guard Clauses | Nesting hides the normal path |
| Replace Conditional with Polymorphism | Branching on type selects behaviour |
| Introduce Null Object | Null checks for the same object repeat |
| Introduce Assertion | Code assumes a condition silently |

### Simplifying calls: `references/simplifying-calls.md`

| Technique | Use when |
| --- | --- |
| Rename Method | The name does not say what it does |
| Add Parameter | A method needs more information |
| Remove Parameter | A parameter is unused |
| Separate Query from Modifier | A method returns a value and changes state |
| Parameterize Method | Several methods differ only by a value |
| Replace Parameter with Explicit Methods | A parameter selects which code runs |
| Preserve Whole Object | Several values from one object are passed separately |
| Replace Parameter with Method Call | The callee can obtain the value itself |
| Introduce Parameter Object | The same group of parameters repeats |
| Remove Setting Method | A field must not change after creation |
| Hide Method | A method is not used outside its class |
| Replace Constructor with Factory Method | Creation needs more than setting fields |
| Replace Error Code with Exception | A special return value signals failure |
| Replace Exception with Test | An exception is used for an expected case |

### Dealing with generalization: `references/generalization.md`

| Technique | Use when |
| --- | --- |
| Pull Up Field | Subclasses have the same field |
| Pull Up Method | Subclasses have the same method |
| Pull Up Constructor Body | Subclass constructors are mostly identical |
| Push Down Method | Behaviour is used by only some subclasses |
| Push Down Field | A field is used by only some subclasses |
| Extract Subclass | Features are used only in some cases |
| Extract Superclass | Two classes share fields and methods |
| Extract Interface | Clients use the same subset of an interface |
| Collapse Hierarchy | Subclass and superclass are practically the same |
| Form Template Method | Subclasses run the same steps with different details |
| Replace Inheritance with Delegation | A subclass uses little of, or misfits, its parent |
| Replace Delegation with Inheritance | A class forwards everything to one delegate |

## Common sequences

| Starting point | Sequence |
| --- | --- |
| Long function | Extract Variable → Replace Temp with Query → Extract Method (repeat) → Decompose Conditional |
| Long function, tangled locals | Replace Method with Method Object → Extract Method inside the new object |
| Repeated type switch | Extract Method on the switch → Move Method to the data owner → Replace Type Code with Subclasses or State/Strategy → Replace Conditional with Polymorphism |
| God class | Extract Class per cohesive field group → Move Method → Hide Delegate where clients should not see the split |
| Primitive carrying rules | Replace Data Value with Object → Move Method (validation, formatting, comparison) into it → Change Value to Reference only if identity matters |
| Wide signature | Preserve Whole Object or Introduce Parameter Object → Move Method into the new object → Remove Parameter |
| Duplicated siblings | Extract Method in each → Pull Up Method, or Form Template Method when steps differ |
| Wrong inheritance | Replace Inheritance with Delegation → Extract Interface for what clients really use |
| Deep nesting | Replace Nested Conditional with Guard Clauses → Consolidate Conditional Expression → Decompose Conditional |

## Pairs that undo each other

Extract Method / Inline Method. Extract Class / Inline Class. Hide Delegate / Remove Middle Man. Pull Up / Push Down. Change Value to Reference / Change Reference to Value. Replace Inheritance with Delegation / Replace Delegation with Inheritance. Extract Variable / Inline Temp. Add Parameter / Remove Parameter. Unidirectional / Bidirectional association.

Neither direction is "the good one". Choose by the pain present now. If you find yourself applying a technique and its inverse in turns, the pain is not named clearly: go back to step 1.
