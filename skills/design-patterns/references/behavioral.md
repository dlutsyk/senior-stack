# Behavioral patterns

Ways to distribute algorithms and responsibilities between objects.

## Chain of Responsibility

**Intent:** pass a request along a chain of handlers; each handler decides to process it, pass it on, or stop it.

**Reach for it when**
- A request goes through ordered checks or steps (authentication, validation, rate limiting, caching) that should be added, removed or reordered independently.
- The handler for a request is not known in advance and is found by trying candidates in order (event bubbling up a UI tree).

**Shape**

```
interface Handler
  method handle(request): Response

abstract class BaseHandler implements Handler
  field next: Handler
  method handle(request) return next != null ? next.handle(request) : defaultResponse

class AuthHandler extends BaseHandler
  method handle(request)
    if not request.hasValidToken(): return Response.unauthorized()     // stops the chain
    return super.handle(request)

chain = new AuthHandler(new RateLimitHandler(new CacheHandler(new AppHandler())))
```

Function form: a list of `(request, next) -> response` functions folded into one.

**Skip it when:** the steps are fixed and few (call them in sequence); or every request must be handled and nothing guarantees a handler will take it.

**Relatives:** Decorator never stops the request. Command objects are what travels down the chain. Often follows Composite parent links.

## Command

**Intent:** turn a request into a standalone object holding everything about the request, so it can be passed, queued, logged, scheduled and undone.

**Reach for it when**
- The same operation is triggered from several places (button, shortcut, menu, API).
- Operations must be queued, retried, scheduled or sent elsewhere.
- Undo/redo or an audit log of operations is required.

**Shape**

```
interface Command
  method execute()
  method undo()

class PasteCommand implements Command
  field editor: Editor              // receiver
  field backup: String
  method execute()
    backup = editor.text
    editor.replaceSelection(clipboard.get())
  method undo()
    editor.text = backup

class History
  field stack: List<Command>
  method run(c: Command) c.execute(); stack.push(c)
  method undoLast() stack.pop().undo()
```

Smallest form: a function value. Move to objects when undo, serialisation or metadata is needed.

**Skip it when:** the operation is called from one place, immediately, with no undo or queueing. A direct call is clearer.

**Relatives:** Memento stores the state for undo. Strategy parametrises *how*; Command parametrises *what and when*. Prototype copies commands into history.

## Iterator

**Intent:** traverse the elements of a collection without exposing its underlying representation.

**Reach for it when**
- A collection has a non-trivial structure (tree, graph, paged remote resource) and clients should not know it.
- Several traversal orders are needed over the same structure.
- Traversal code is duplicated across clients.

**Shape**

```
interface Iterator<T>
  method hasNext(): Bool
  method next(): T

interface Collection<T>
  method iterator(): Iterator<T>

class DepthFirstIterator implements Iterator<Node>
  field stack: List<Node>
  method hasNext() return not stack.isEmpty()
  method next()
    node = stack.pop()
    stack.pushAll(node.children reversed)
    return node
```

**Skip it when:** the language's built-in iteration works on the collection. It nearly always does: implement the language's iteration protocol instead of inventing an interface.

**Relatives:** walks Composite trees. Factory Method lets collections return matching iterators. Memento can capture iteration position.

## Mediator

**Intent:** reduce chaotic dependencies between objects by forcing them to communicate only through one coordinating object.

**Reach for it when**
- Many components reference each other directly, so none can be reused or changed alone (form fields enabling and disabling each other).
- Interaction rules are scattered over the components and should be readable in one place.

**Shape**

```
interface Mediator
  method notify(sender: Component, event: String)

class CheckoutDialog implements Mediator
  field shippingSelect, giftCheckbox, messageInput, submitButton
  method notify(sender, event)
    if sender == giftCheckbox and event == "toggle":
      messageInput.setVisible(giftCheckbox.checked)
    if event == "change":
      submitButton.setEnabled(allValid())

class Component
  field mediator: Mediator
  method changed() mediator.notify(this, "change")
```

Components know only the mediator interface.

**Skip it when:** there are two or three collaborators. And watch its size: a mediator that knows everything becomes a god object. Split by interaction area.

**Relatives:** usually implemented with Observer. Facade is one-directional and unknown to the subsystem.

## Memento

**Intent:** capture and restore an object's previous state without revealing the details of its implementation.

**Reach for it when**
- Snapshots are needed for undo, rollback or checkpoints.
- Direct access to the object's fields from outside would break encapsulation.

**Shape**

```
class Editor                                  // originator
  field text, cursor, selection
  method save(): Snapshot
    return new Snapshot(text, cursor, selection)
  method restore(s: Snapshot)
    text = s.text; cursor = s.cursor; selection = s.selection

class Snapshot                                // memento: immutable, opaque to others
  // readable only by Editor

class History                                 // caretaker
  field snapshots: List<Snapshot>
  method push(s); method pop(): Snapshot
```

Only the originator creates and reads snapshots. The caretaker stores them without looking inside.

**Skip it when:** state is large and snapshots are frequent (store diffs or inverse commands instead); or state is already an immutable value, in which case keeping the old value *is* the memento.

**Relatives:** used with Command for undo. Prototype is a simpler substitute when the whole object can be cloned.

## Observer

**Intent:** define a subscription mechanism to notify multiple objects about events that happen to the object they observe.

**Reach for it when**
- A change in one object requires changing others, and the set of others is unknown or changes at runtime.
- The publisher must not depend on its subscribers.

**Shape**

```
class EventManager
  field listeners: Map<EventType, List<Listener>>
  method subscribe(type, listener)
  method unsubscribe(type, listener)
  method notify(type, data)
    for l in listeners[type]: l.update(data)

class Editor
  field events: EventManager
  method save()
    ...
    events.notify("save", file)

class EmailAlert implements Listener
  method update(file) ...
```

**Must handle:** unsubscription (leaks), order of notification (do not rely on it), errors in one listener (must not block the others), re-entrancy (a listener triggering the same event).

**Skip it when:** there is one known subscriber (call it directly); or the flow becomes untraceable because events trigger events. An explicit call sequence is easier to follow than a cascade.

**Relatives:** Mediator centralises; Observer distributes. Chain of Responsibility passes to one handler at a time; Observer broadcasts to all.

## State

**Intent:** let an object alter its behaviour when its internal state changes, as if it changed its class.

**Reach for it when**
- An object behaves differently depending on its current state, there are many states, and state-specific code changes often.
- Methods are full of conditionals on the same state field.
- Transitions have rules that should be explicit.

**Shape**

```
interface DocumentState
  method publish(doc: Document)
  method edit(doc: Document)

class Draft implements DocumentState
  method publish(doc) doc.changeState(new InReview())
  method edit(doc) doc.applyEdit()

class InReview implements DocumentState
  method publish(doc) if doc.approvedBy(admin): doc.changeState(new Published())
  method edit(doc) fail "locked while in review"

class Document
  field state: DocumentState
  method publish() state.publish(this)
  method changeState(s) state = s
```

Table form: `transitions[(state, event)] -> (nextState, action)`.

**Skip it when:** there are two or three states and they rarely change. A conditional or an enum with a transition function is clearer.

**Relatives:** same structure as Strategy; states know about each other and drive transitions, strategies do not.

## Strategy

**Intent:** define a family of algorithms, put each in its own unit, and make them interchangeable.

**Reach for it when**
- A unit has several variants of an algorithm selected by a conditional, and the conditional grows.
- The algorithm must be chosen at runtime or supplied by the caller.
- Algorithm details (data, dependencies) should be isolated from the code that uses the result.

**Shape**

```
interface RouteStrategy
  method build(from, to): Route

class RoadRoute implements RouteStrategy ...
class WalkingRoute implements RouteStrategy ...
class TransitRoute implements RouteStrategy ...

class Navigator
  field strategy: RouteStrategy
  method setStrategy(s)
  method route(from, to) return strategy.build(from, to)
```

Smallest form: `navigator.route(from, to, buildRoute: Function)`.

**Skip it when:** there are two variants that never change (keep the `if`); or callers would have to understand every strategy to choose one, with no sensible default.

**Relatives:** Template Method does the same with inheritance. Decorator changes the skin, Strategy the guts. Often the target of Replace Type Code with State/Strategy.

## Template Method

**Intent:** define the skeleton of an algorithm in a base unit and let variants override specific steps without changing the structure.

**Reach for it when**
- Several classes contain almost the same algorithm with small differences in some steps.
- Clients should extend particular steps but not the overall order.

**Shape**

```
abstract class DataImporter
  method run(path)                       // the template method; not overridable
    raw = read(path)
    rows = parse(raw)
    valid = filter(rows, isValid)
    store(valid)
    afterImport()                        // hook: optional, empty by default

  abstract method parse(raw): List<Row>
  method isValid(row): Bool return true
  method afterImport() pass

class CsvImporter extends DataImporter
  method parse(raw) ...
class JsonImporter extends DataImporter
  method parse(raw) ...
```

Function form: `runImport(path, parse, isValid = alwaysTrue)`.

**Skip it when:** many steps vary (the skeleton gives no value, and variants fight the fixed order); or steps must be recombined at runtime. Use Strategy.

**Relatives:** Factory Method is a template step that creates. Reached through the Form Template Method refactoring.

## Visitor

**Intent:** separate an algorithm from the object structure it operates on, so new operations can be added without changing the classes of the elements.

**Reach for it when**
- A stable set of element types (AST nodes, document elements, shapes) needs many unrelated operations (export, validate, measure, render).
- Operations should not pollute the element classes, or belong to a different layer.

**Shape**

```
interface Visitor
  method visitCircle(c: Circle)
  method visitRectangle(r: Rectangle)
  method visitGroup(g: Group)

interface Shape
  method accept(v: Visitor)

class Circle implements Shape
  method accept(v) v.visitCircle(this)          // double dispatch

class XmlExporter implements Visitor
  method visitCircle(c) ...
  method visitRectangle(r) ...
  method visitGroup(g) for child in g.children: child.accept(this)
```

Language with exhaustive pattern matching over a closed set of types: a function with a `match` is the same thing, with the compiler checking completeness.

**Skip it when:** element types are added often (every visitor must change); or there are one or two operations (put them on the elements). Visitors also need access to element internals, which can weaken encapsulation.

**Relatives:** runs over Composite structures, usually with Iterator. A more powerful Command: one operation across many types.
