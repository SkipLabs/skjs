// Regression test (#76): `this: never` and generic `this: T` (`T extends void`
// / `T extends undefined`) must NOT collapse to receiverless `NoThis`.
// `this: never` is uncallable and `T` may be instantiated with `never`.

function neverThis(this: never): void {}

export function callNeverThis(): void {
  // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
  neverThis();
}

export function assignNeverThisToVoid(): (this: void) => void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: (this: void) => void = neverThis;
  return g;
}

export function assignNeverThisToNoThis(): () => void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: () => void = neverThis;
  return g;
}

export function callGenericVoidThis<T extends void>(
  f: (this: T) => void,
): void {
  // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
  f();
}

export function assignGenericVoidThis<T extends void>(
  f: (this: T) => void,
): (this: void) => void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: (this: void) => void = f;
  return g;
}

export function callGenericUndefinedThis<T extends undefined>(
  f: (this: T) => void,
): void {
  // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
  f();
}

// Inside `function f(this: never)`, `this` is bound with type `never` (not
// receiverless).
export function observeNeverThis(this: never): never {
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
