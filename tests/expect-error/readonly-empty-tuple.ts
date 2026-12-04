// `readonly []` is an empty readonly tuple (`length: 0`), not `ReadonlyArray<never>`.
// Currently `TAReadonly(TAEmptyArray())` silently normalizes to `ReadonlyArray<never>`
// instead of `SKJS_ReadonlyTuple0` (SkipLabs/skjs#76).

type EmptyRo = readonly [];
type EmptyRoLen = EmptyRo["length"];
type EmptyRoElem = EmptyRo[number];
// @skjs-expect-error Property '0' does not exist on this type
type EmptyRoAt0 = EmptyRo[0];

// 1. Display / shape: currently degrades to `readonly never[]`.
function checkShape(e: EmptyRo): void {
  __SKJS_show_expanded(e, "readonly never[]");
}

// 2. `length` is currently `number` instead of `0`.
function checkLength(e: EmptyRo): 0 {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return e.length;
}

function checkLengthType(n: EmptyRoLen): 0 {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return n;
}

// 3. `readonly never[]` is currently accepted as `readonly []` (tsc rejects:
// Target allows only 0 element(s) but source may have more).
function checkFromReadonlyNeverArray(xs: readonly never[]): EmptyRo {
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

// 6. Rest parameter `(...args: readonly []) => void` is currently widened to
// `(...args: readonly never[]) => void`, so assigning it to a `readonly never[]`
// rest function currently succeeds (tsc rejects).
function emptyRestFn(..._args: EmptyRo): void {}

function checkEmptyRest(): void {
  emptyRestFn();
  // @skjs-expect-error Argument is not assignable to the parameter's type
  emptyRestFn(1);
  const widened: (...args: readonly never[]) => void = emptyRestFn;
  void widened;
}

// 7. Homomorphic mapped type over `readonly []` currently yields `readonly never[]`.
type HomId<T> = { [P in keyof T]: T[P] };
function checkHomomorphic(x: HomId<EmptyRo>): void {
  __SKJS_show_expanded(x, "readonly never[]");
}
