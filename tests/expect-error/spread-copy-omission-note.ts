// Tests for the diagnostic continuation note explaining why a method copied
// through object spread or object rest becomes optional (`T | undefined`).

interface Greeter {
  greet(): string;
}

class PrototypeReader {
  value: number = 1;
  read(): number {
    return this.value;
  }
}

class StaticReader {
  static readonly value: number = 1;
  static read(): number {
    return 1;
  }
}

declare const SYM: unique symbol;

interface SymGreeter {
  [SYM](): string;
}

type OptGreeter = {
  greet?(): string;
};

class OwnReader {
  read: () => number = () => 1;
}

// 1. Direct call on object spread of an interface method.
function spreadInterfaceMethodDirect(g: Greeter): string {
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: Greeter) => string | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'greet' may be undefined (prototype and non-enumerable properties are not copied)
  return { ...g }.greet();
}

// 2. Call via variable bound to object spread of an interface method.
function spreadInterfaceMethodVar(g: Greeter): string {
  const copy = { ...g };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: Greeter) => string | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'greet' may be undefined (prototype and non-enumerable properties are not copied)
  return copy.greet();
}

// 3. Class prototype method via object spread.
function spreadClassPrototypeMethod(source: PrototypeReader): number {
  const copy = { ...source };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: PrototypeReader) => number | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'read' may be undefined (prototype and non-enumerable properties are not copied)
  return copy.read();
}

// 4. Class prototype method via object rest destructuring.
function restClassPrototypeMethod(source: PrototypeReader): number {
  const { value, ...copy } = source;
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: PrototypeReader) => number | undefined' is not a function
  // @skjs-expect-error-line3 Object rest copies only own enumerable properties, so 'read' may be undefined (prototype and non-enumerable properties are not copied)
  return copy.read();
}

// 5. Static method via object spread (own but non-enumerable).
function spreadStaticMethod(): number {
  const copy = { ...StaticReader };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '() => number | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'read' may be undefined (prototype and non-enumerable properties are not copied)
  return copy.read();
}

// 6. Bracket / string-literal access call on object spread.
function spreadBracketAccess(g: Greeter): string {
  const copy = { ...g };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: Greeter) => string | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'greet' may be undefined (prototype and non-enumerable properties are not copied)
  return copy["greet"]();
}

// 7. Symbol-keyed method via object spread.
function spreadSymbolMethod(s: SymGreeter): string {
  const copy = { ...s };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: SymGreeter) => string | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so this symbol property may be undefined (prototype and non-enumerable properties are not copied)
  return copy[SYM]();
}

// 8. Property access on aliased copy-omitted method (`copy.read.call(...)`).
function spreadAliasedPropertyAccess(source: PrototypeReader): number {
  const alias: { readonly read: (this: PrototypeReader) => number } = source;
  const copy = { ...alias };
  // @skjs-expect-error Property access is not allowed on this type
  // @skjs-expect-error-line2 This has type 'undefined'
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'read' may be undefined (prototype and non-enumerable properties are not copied)
  return copy.read.call(source);
}

// 9. Assigning a copy-omitted method to a non-optional function type.
function spreadAssignToNonOptional(
  source: PrototypeReader,
): (this: PrototypeReader) => number {
  const copy = { ...source };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type 'undefined'
  // @skjs-expect-error-line3 is not assignable to type '(this: PrototypeReader) => number'
  // @skjs-expect-error-line4 Object spread copies only own enumerable properties, so 'read' may be undefined (prototype and non-enumerable properties are not copied)
  const fn: (this: PrototypeReader) => number = copy.read;
  return fn;
}

// 10. Optional chaining on a spread receiver still fails on the omitted method.
function spreadOptionalChainReceiver(
  g: Greeter,
  flag: boolean,
): string | undefined {
  const copy = flag ? { ...g } : undefined;
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: Greeter) => string | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'greet' may be undefined (prototype and non-enumerable properties are not copied)
  return copy?.greet();
}

// 11. Re-spreading a spread result preserves the copy-omission note.
function respreadMethod(g: Greeter): string {
  const copy1 = { ...g };
  const copy2 = { ...copy1 };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: Greeter) => string | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'greet' may be undefined (prototype and non-enumerable properties are not copied)
  return copy2.greet();
}

// Control A: an already-optional method must NOT blame the spread.
function spreadAlreadyOptionalMethod(o: OptGreeter): string {
  const copy = { ...o };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: <shape>) => string | undefined' is not a function
  // @skjs-expect-error-line3
  return copy.greet();
}

// Control B: an own function field survives spreading without error.
function spreadOwnFunctionField(source: OwnReader): number {
  const copy = { ...source };
  return copy.read();
}

// Control C: overwriting a spread method with an own function clears omission.
function spreadOverwrittenMethod(g: Greeter): string {
  const copy = { ...g, greet: () => "ok" };
  return copy.greet();
}

// Control D: narrowing away `undefined` clears copy omission (only detached `this` remains).
function spreadNarrowedMethod(g: Greeter): string {
  const copy = { ...g };
  if (copy.greet !== undefined) {
    // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
    // @skjs-expect-error-line2 Type {
    // @skjs-expect-error-line3 is not assignable to type '{ readonly greet: (this: Greeter) => string; }'
    // @skjs-expect-error-line4 The field 'greet' is missing
    // @skjs-expect-error-line5
    return copy.greet();
  }
  return "";
}
