// Regression test (#76): an unconstrained type parameter `T` (or `T extends
// unknown`) in a template literal interpolation — including when unioned with
// `string` — must be rejected with TS2322 rather than silently absorbed into
// `string` (matching tsc).

// @skjs-expect-error Type 'string | T' is not assignable to type 'string | number | bigint | boolean | null | undefined'
type UnconstrainedWithString<T> = `prefix_${string | T}`;

// @skjs-expect-error Type 'string | T' is not assignable to type 'string | number | bigint | boolean | null | undefined'
type BareUnconstrainedWithString<T> = `${T | string}`;

// @skjs-expect-error Type 'string | T' is not assignable to type 'string | number | bigint | boolean | null | undefined'
type UnknownConstraintWithString<T extends unknown> = `prefix_${string | T}`;

// @skjs-expect-error Type 'T' is not assignable to type 'string | number | bigint | boolean | null | undefined'
type BareUnconstrained<T> = `${T}`;

// Sanity: a string-constrained type parameter unioned with `string` IS valid
// and simplifies to `prefix_${string}` (matching tsc).
type StringConstrainedWithString<T extends string> = `prefix_${string | T}`;

export function useValid<T extends string>(
  x: StringConstrainedWithString<T>,
): `prefix_${string}` {
  return x;
}
