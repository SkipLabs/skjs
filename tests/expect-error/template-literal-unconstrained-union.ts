// Pinning test (#76): an unconstrained type parameter `T` (or `T extends
// unknown`) unioned with `string` in a template literal interpolation currently
// gets silently absorbed into `string` because `clause.stypes is None()` sets
// `irreducible` rather than `notStringifiable`, and `primMask & 4` short-
// circuits before `irreducible`. tsc rejects all of these with TS2322.

// Currently silently collapses to `prefix_${string}`; should error (TS2322).
type UnconstrainedWithString<T> = `prefix_${string | T}`;

// Currently silently collapses to `string`; should error (TS2322).
type BareUnconstrainedWithString<T> = `${T | string}`;

// Currently silently collapses to `prefix_${string}`; should error (TS2322).
type UnknownConstraintWithString<T extends unknown> = `prefix_${string | T}`;

// Bare unconstrained `T` currently reports SKJS9018 instead of TS2322.
// @skjs-expect-error Template literal types are only supported when every interpolation has finitely many values, which this one does not
type BareUnconstrained<T> = `${T}`;

// Sanity: a string-constrained type parameter unioned with `string` IS valid
// and simplifies to `string` / `prefix_${string}` (matching tsc).
type StringConstrainedWithString<T extends string> = `prefix_${string | T}`;

export function useValid<T extends string>(
  x: StringConstrainedWithString<T>,
): `prefix_${string}` {
  return x;
}

export function useUnconstrained(
  a: UnconstrainedWithString<symbol>,
  b: BareUnconstrainedWithString<object>,
  c: UnknownConstraintWithString<symbol>,
): void {
  void a;
  void b;
  void c;
}
