///////////////////////////////////////////////////////////////////////////////
// Tests for shadowing `tparamKeyOfTargets` inside tuple/array homomorphic
// mapped types (`tryNormalizeHomomorphicSequence`).
//
// When a tuple- or array-preserving homomorphic mapped type binds `[P in keyof T]`,
// `P` shadows any enclosing type parameter `P extends keyof U`. An inner mapped
// type `{ [Q in P]: ... }` must therefore NOT inherit `readonly` or `?`
// modifiers from `U`.
///////////////////////////////////////////////////////////////////////////////

type ShadowKey<U, P extends keyof U, T> = {
  [P in keyof T]: { [Q in P]: number };
};

type UReadonlyField = { readonly 0: boolean };
type UOptionalField = { 0?: boolean };
type UReadonlyNumIdx = { readonly [n: number]: boolean };

// 1. Tuple branch: `P` is bound to `"0"` (not `P extends keyof UReadonlyField`),
//    so `{ [Q in P]: number }` produces mutable `{ 0: number }`.
function shadowTupleReadonly(x: ShadowKey<UReadonlyField, 0, [string]>): void {
  x[0][0] = 42;
}

// 2. Tuple branch: `P` does NOT inherit `?` optionality from `UOptionalField`,
//    so `{ 0: number }` requires property `0`.
function shadowTupleOptional(): ShadowKey<UOptionalField, 0, [string]> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return [{}];
}

// 3. Array branch: `P` is bound to `number` (not `P extends keyof UReadonlyNumIdx`),
//    so `{ [Q in P]: number }` produces mutable `{ [Q: number]: number }`.
function shadowArrayReadonly(
  x: ShadowKey<UReadonlyNumIdx, number, string[]>,
): void {
  const el = x[0];
  if (el !== undefined) {
    el[0] = 42;
  }
}
