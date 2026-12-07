// Pinning test (#76): `this: never` and generic `this: T` (`T extends void` /
// `T extends undefined`) currently collapse to receiverless `NoThis` because
// `receiverlessThisFrom` checks `STypes.all(...)` (vacuously true for empty
// `never`) on `getSTypes`/`concreteTypes` (which strip `clause.vars`).
// Calling or assigning them as free functions is unsound and rejected by tsc.

function neverThis(this: never): void {}

export function callNeverThis(): void {
  // Currently silently accepted; should fail (void is not assignable to never).
  neverThis();
}

export function assignNeverThisToVoid(): (this: void) => void {
  // Currently silently accepted; should fail.
  const g: (this: void) => void = neverThis;
  return g;
}

export function assignNeverThisToNoThis(): () => void {
  // Currently silently accepted; should fail.
  const g: () => void = neverThis;
  return g;
}

export function callGenericVoidThis<T extends void>(
  f: (this: T) => void,
): void {
  // Currently silently accepted; should fail (T could be never).
  f();
}

export function assignGenericVoidThis<T extends void>(
  f: (this: T) => void,
): (this: void) => void {
  // Currently silently accepted; should fail (T could be never).
  const g: (this: void) => void = f;
  return g;
}

export function callGenericUndefinedThis<T extends undefined>(
  f: (this: T) => void,
): void {
  // Currently silently accepted; should fail (T could be never).
  f();
}

// Inside `function f(this: never)`, `this` should have type `never` rather
// than being treated as receiverless and left unbound.
export function observeNeverThis(this: never): never {
  // @skjs-expect-error 'this' is not available in this context
  return this;
}

// Sanity: concrete `this: void`, `this: undefined`, and `this: void | undefined`
// remain receiverless free functions.
function unionVoidUndef(this: void | undefined): number {
  return 1;
}
export function concreteVoidUnionStaysFree(): number {
  const g: () => number = unionVoidUndef;
  return g();
}
