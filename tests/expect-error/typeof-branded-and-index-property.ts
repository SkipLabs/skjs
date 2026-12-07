// Pinning test (#76): top-level `typeof expr.prop` currently flattens via
// `getSTypes` / `concreteTypes` (stripping `clause.brands`) and only checks
// named fields (ignoring index signatures), so branded primitive brand fields
// and index-signature properties are wrongly rejected with TS2339.

type UserId = string & { readonly __brand: "UserId" };
declare const userId: UserId;
declare const optBranded: string & { readonly __tag?: "A" };
declare const dict: { [k: string]: number };
declare const closedObj: Closed<{ a: number }>;

// Branded primitive brand field: currently fails with TS2339; should be "UserId".
// @skjs-expect-error Property '__brand' does not exist on this type
type BrandTag = typeof userId.__brand;

// Optional brand field: currently fails with TS2339; should be "A" | undefined.
// @skjs-expect-error Property '__tag' does not exist on this type
type OptBrandTag = typeof optBranded.__tag;

// Index-signature property at top level: currently fails with TS2339; should
// be `number | undefined` (matching SKJS's sound indexed-read semantics).
// @skjs-expect-error Property 'foo' does not exist on this type
type DictFoo = typeof dict.foo;

// Boxed primitive property on a branded primitive still resolves.
type BrandLen = typeof userId.length;

// Missing property on Closed<T> (never-valued index) must still error.
// @skjs-expect-error Property 'missing' does not exist on this type
type ClosedMissing = typeof closedObj.missing;

export function testLen(n: BrandLen): number {
  return n;
}
