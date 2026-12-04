// `readonly []` normalizes to the exact empty readonly tuple (`SKJS_ReadonlyTuple0`,
// `length: 0`), not `ReadonlyArray<never>` (SkipLabs/skjs#76).

type EmptyRo = readonly [];
type EmptyRoLen = EmptyRo["length"];
type EmptyRoElem = EmptyRo[number];
// @skjs-expect-error Property '0' does not exist on this type
type EmptyRoAt0 = EmptyRo[0];

// 1. Display / shape: empty readonly tuple `readonly []`.
function checkShape(e: EmptyRo): void {
  __SKJS_show_expanded(e, "readonly []");
}

// 2. `length` is literal `0`, not widened `number`.
function checkLength(e: EmptyRo): 0 {
  return e.length;
}

function checkLengthType(n: EmptyRoLen): 0 {
  return n;
}

// 3. `readonly never[]` is not assignable to `readonly []` (matching tsc:
// Target allows only 0 element(s) but source may have more).
function checkFromReadonlyNeverArray(xs: readonly never[]): EmptyRo {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return xs;
}

// 4. `readonly []` is assignable to `readonly T[]` and `readonly unknown[]`,
// and `[] as const` is assignable to `readonly []`.
function checkSubtyping(e: EmptyRo): readonly number[] {
  let fromConst: EmptyRo = [] as const;
  void fromConst;
  const asUnknown: readonly unknown[] = e;
  void asUnknown;
  const asNever: readonly never[] = e;
  void asNever;
  return e;
}

// 5. `(readonly [])[number]` is `never`.
function checkElemNever(x: EmptyRoElem): string {
  return x;
}

// 6. Rest parameter `(...args: readonly []) => void` is an exact 0-arity tuple rest,
// rejecting calls with any argument as too many arguments (rather than `never` mismatch).
function emptyRestFn(..._args: EmptyRo): void {}

function checkEmptyRest(): void {
  emptyRestFn();
  // @skjs-expect-error Too many arguments for this call
  emptyRestFn(1);
  const widened: (...args: readonly never[]) => void = emptyRestFn;
  void widened;
}

// 7. Homomorphic mapped type over `readonly []` preserves `readonly []`.
type HomId<T> = { [P in keyof T]: T[P] };
function checkHomomorphic(x: HomId<EmptyRo>): void {
  __SKJS_show_expanded(x, "readonly []");
}
