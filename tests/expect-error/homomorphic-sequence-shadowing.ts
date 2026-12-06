///////////////////////////////////////////////////////////////////////////////
// Pinning tests for shadowing `tparamKeyOfTargets` inside tuple/array
// homomorphic mapped types (`tryNormalizeHomomorphicSequence`).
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
//    so `{ [Q in P]: number }` should produce mutable `{ 0: number }`.
//    Currently `tparamKeyOfTargets` is not cleared for `P`, leaking `readonly`.
function shadowTupleReadonly(x: ShadowKey<UReadonlyField, 0, [string]>): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[0][0] = 42;
}

// 2. Tuple branch: `P` should NOT inherit `?` optionality from `UOptionalField`.
//    Currently `{}` is wrongly accepted for `{ 0: number }`.
function shadowTupleOptional(): ShadowKey<UOptionalField, 0, [string]> {
  return [{}];
}

// 3. Array branch: `P` is bound to `number` (not `P extends keyof UReadonlyNumIdx`),
//    so `{ [Q in P]: number }` should produce mutable `{ [Q: number]: number }`.
//    Currently `tparamKeyOfTargets` is not cleared for `P`, leaking `readonly`.
function shadowArrayReadonly(
  x: ShadowKey<UReadonlyNumIdx, number, string[]>,
): void {
  const el = x[0];
  if (el !== undefined) {
    // @skjs-expect-error Type is not assignable to the assignment target's type
    el[0] = 42;
  }
}
