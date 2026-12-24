# Structural patterns

Ways to assemble objects into larger structures while keeping the structures flexible.

## Adapter

**Intent:** let units with incompatible interfaces work together by wrapping one in the interface the other expects.

**Reach for it when**
- You need an existing or third-party unit whose interface does not match your code.
- You want your code to depend on your own interface, not on a vendor's (a boundary that keeps their types out).

**Shape**

```
interface PaymentGateway                    // what our code wants
  method charge(amount: Money, card: Card): Receipt

class VendorSdk                             // what we have, cannot change
  method makePayment(cents: Int, pan: String, exp: String): VendorResult

class VendorGatewayAdapter implements PaymentGateway
  field sdk: VendorSdk
  method charge(amount, card): Receipt
    result = sdk.makePayment(amount.toCents(), card.number, card.expiry)
    return toReceipt(result)
```

Translation of data and errors lives only in the adapter.

**Skip it when:** you can change the source interface directly; or the mismatch is one call (convert inline).

**Relatives:** Facade defines a new interface over many objects; Adapter makes an existing interface usable. Decorator keeps the interface; Adapter changes it.

## Bridge

**Intent:** split a unit that varies along two independent dimensions into two hierarchies, abstraction and implementation, connected by composition.

**Reach for it when**
- Classes multiply as a product of two axes: `WindowsDarkButton`, `LinuxLightButton`...
- Both axes must be extensible independently, or the implementation must be switched at runtime.

**Shape**

```
interface Device                              // implementation axis
  method setVolume(v); method power(on)
class Tv implements Device ...
class Radio implements Device ...

class Remote                                  // abstraction axis
  field device: Device
  method mute() device.setVolume(0)
class AdvancedRemote extends Remote
  method sleepAfter(minutes) ...
```

N abstractions + M implementations instead of N × M classes.

**Skip it when:** there is one axis of variation (plain Strategy or plain subtypes are enough), or the two axes are not truly independent.

**Relatives:** Abstract Factory can create matching pairs. Same shape as Strategy; the intent differs: structure that scales in two directions, not swapping an algorithm.

## Composite

**Intent:** compose objects into tree structures and let clients treat individual objects and compositions uniformly.

**Reach for it when**
- The core model is a tree: files and folders, UI nodes, org units, expression trees, order with bundles.
- Client code should run the same operation on a leaf and on a whole subtree without checking which it has.

**Shape**

```
interface Item
  method price(): Money

class Product implements Item
  method price() return ownPrice

class Box implements Item
  field children: List<Item>
  method add(item); method remove(item)
  method price() return sum(child.price() for child in children) + packagingCost
```

**Skip it when:** the structure is not recursive, or leaves and containers have little in common (the shared interface becomes too general to be useful).

**Relatives:** traverse with Iterator; add operations with Visitor; build with Builder; share leaves with Flyweight; Chain of Responsibility often runs up the parent links.

## Decorator

**Intent:** attach new behaviour to an object by wrapping it in an object with the same interface.

**Reach for it when**
- Behaviours must be added and removed at runtime, or combined freely (compression + encryption + logging).
- Subclassing would require a class per combination, or the class cannot be extended.

**Shape**

```
interface DataSource
  method write(data); method read(): Data

class FileDataSource implements DataSource ...

class DataSourceDecorator implements DataSource
  field wrappee: DataSource
  method write(data) wrappee.write(data)
  method read() return wrappee.read()

class Encrypted extends DataSourceDecorator
  method write(data) wrappee.write(encrypt(data))
  method read() return decrypt(wrappee.read())
class Compressed extends DataSourceDecorator ...

source = new Encrypted(new Compressed(new FileDataSource("data")))
```

Function form: `withRetry(withLogging(handler))`.

**Skip it when:** order of wrappers changes behaviour in ways callers cannot reason about; the interface is wide (every decorator must forward everything); one fixed extra behaviour is needed (just put it in the class).

**Relatives:** Proxy has the same shape but manages the object's lifecycle and access itself; a Decorator is composed by the client. Strategy changes the inside; Decorator changes the outside.

## Facade

**Intent:** provide a simple interface to a complex subsystem.

**Reach for it when**
- Client code needs a small part of a large library or subsystem and would otherwise orchestrate many objects.
- You want layers: one entry point per subsystem, and subsystems talk only through those.

**Shape**

```
class VideoConverter                           // facade
  method convert(file: Path, format: String): File
    source = new VideoFile(file)
    codec = CodecFactory.extract(source)
    buffer = BitrateReader.read(source, codec)
    result = BitrateReader.convert(buffer, targetCodec(format))
    return new AudioMixer().fix(result)
```

The subsystem stays usable directly for clients that need more.

**Skip it when:** it starts accumulating unrelated methods and becomes a god object coupled to everything. Split into several facades by use case.

**Relatives:** Mediator coordinates peers that know it; a Facade is unknown to its subsystem. Abstract Factory can replace it when only creation needs hiding.

## Flyweight

**Intent:** fit more objects into memory by sharing the state that many of them have in common.

**Reach for it when**
- An application creates a huge number of similar objects and memory is a measured problem.
- Their state can be split into *intrinsic* (shared, immutable: texture, glyph shape, type data) and *extrinsic* (per-use: position, owner).

**Shape**

```
class TreeType                                  // flyweight: intrinsic, immutable
  field name, color, texture
  method draw(canvas, x, y)

class TreeTypeFactory
  field cache: Map<Key, TreeType>
  method get(name, color, texture): TreeType
    return cache.getOrCreate(key(name, color, texture))

class Tree                                      // context: extrinsic
  field x, y
  field type: TreeType
```

**Skip it when:** there is no measured memory problem. The pattern trades clarity and some CPU for RAM.

**Relatives:** shared leaves of a Composite. Unlike Singleton, there are many instances, each immutable.

## Proxy

**Intent:** provide a substitute for another object that controls access to it, doing something before or after the request reaches the original.

**Reach for it when** (one kind per need)
- *Virtual:* a heavy object should be created only when first used.
- *Protection:* only certain callers may use the object.
- *Remote:* the object lives in another process or machine.
- *Caching:* results of expensive calls can be reused.
- *Logging / metering:* every call must be recorded.

**Shape**

```
interface VideoLibrary
  method list(): List<Video>
  method get(id): Video

class RemoteVideoLibrary implements VideoLibrary ...     // real service

class CachedVideoLibrary implements VideoLibrary         // proxy
  field service: VideoLibrary
  field cache
  method get(id): Video
    if not cache.has(id): cache.put(id, service.get(id))
    return cache.get(id)
```

The client cannot tell proxy from real object.

**Skip it when:** the extra behaviour belongs in the object itself, or the added latency and indirection matter more than the control gained.

**Relatives:** Adapter gives a different interface; Proxy the same; Decorator the same with added behaviour chosen by the client.
