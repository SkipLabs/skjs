// Follow-up to SkipLabs/skjs#72 and #1259:
// Intersecting a primitive (or primitive union) with a phantom-branded object
// clause (e.g. `{} & { readonly [sym]: never }` or
// `{ readonly length: number } & { readonly [sym]: never }`) must preserve and
// meet the object clause's phantom brands instead of dropping them in
// `Clauses::getObjectClause()`.

declare const sym: unique symbol;
declare const tagSym: unique symbol;

type BrandedEmpty = {} & { readonly [sym]: never };
type BrandedLength = { readonly length: number } & { readonly [sym]: never };
type BrandA = string & { readonly __brand: "A" };
type TaggedObjA = {} & {
  readonly [tagSym]: { readonly tag: "A"; readonly __phantom: never };
};
type TaggedStrB = string & {
  readonly [tagSym]: { readonly tag: "B"; readonly __phantom: never };
};

// 1. Plain string must NOT satisfy `string & BrandedEmpty`, `BrandedEmpty & string`,
// or `string & BrandedLength`.
// Currently unsoundly accepted because `getObjectClause()` drops `clause.brands`.
function plainToStringBrandedEmpty(s: string): string & BrandedEmpty {
  return s;
}

function plainToBrandedEmptyString(s: string): BrandedEmpty & string {
  return s;
}

function plainToStringBrandedLength(s: string): string & BrandedLength {
  return s;
}

// 2. `string & BrandedEmpty` must be assignable to `BrandedEmpty`.
// Currently rejected because `[sym]: never` was dropped.
function stringBrandedEmptyToBrandedEmpty(
  x: string & BrandedEmpty,
): BrandedEmpty {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 3. `(string | null) & BrandedEmpty` must drop `null` and keep `[sym]: never`.
// Currently unsoundly accepts bare `string`.
function nullableStringInterBrandedEmpty(
  s: string,
): (string | null) & BrandedEmpty {
  return s;
}

// 4. Rigid type parameter plus phantom brand: `string & (T & { readonly [sym]: never })`.
// Currently preserves `T` but drops `[sym]: never`, so `string & T` is unsoundly accepted.
function genericBrandedEmpty<T extends {}>(
  x: string & T,
): string & (T & { readonly [sym]: never }) {
  return x;
}

// 5. Existing primitive brand + object clause phantom brand must preserve BOTH brands.
// Currently drops `[sym]: never`, so `BrandA` is unsoundly accepted.
function primBrandPlusObjBrand(b: BrandA): BrandA & BrandedLength {
  return b;
}

// 6. Same-symbol brand payloads across primitive and branded object must meet,
// not drop the object's brand. Currently `TaggedObjA`'s brand is dropped, so
// `TaggedStrB` is unsoundly accepted where `TaggedStrB & TaggedObjA` is expected.
function primAndObjSameSymbolBrand(x: TaggedStrB): TaggedStrB & TaggedObjA {
  return x;
}

// 7. Narrowing path (`TypeReadContext::intersection_`): `s === x` where `s: string`
// and `x: BrandedEmpty` must retain `[sym]: never` on `s`.
// Currently `s` stays unbranded `string`, so returning `s` as `BrandedEmpty` fails.
function narrowStringAgainstBrandedEmpty(
  s: string,
  x: BrandedEmpty,
): BrandedEmpty {
  if (s === x) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return s;
  }
  return x;
}
