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
function plainToStringBrandedEmpty(s: string): string & BrandedEmpty {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return s;
}

function plainToBrandedEmptyString(s: string): BrandedEmpty & string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return s;
}

function plainToStringBrandedLength(s: string): string & BrandedLength {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return s;
}

// 2. `string & BrandedEmpty` is assignable to `BrandedEmpty`.
function stringBrandedEmptyToBrandedEmpty(
  x: string & BrandedEmpty,
): BrandedEmpty {
  return x;
}

// 3. `(string | null) & BrandedEmpty` drops `null` and keeps `[sym]: never`.
function nullableStringInterBrandedEmpty(
  s: string,
): (string | null) & BrandedEmpty {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return s;
}

// 4. Rigid type parameter plus phantom brand: `string & (T & { readonly [sym]: never })`
// preserves both `T` and `[sym]: never`.
function genericBrandedEmpty<T extends {}>(
  x: string & T,
): string & (T & { readonly [sym]: never }) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 5. Existing primitive brand + object clause phantom brand preserves BOTH brands.
function primBrandPlusObjBrand(b: BrandA): BrandA & BrandedLength {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return b;
}

// 6. Same-symbol brand payloads across primitive and branded object meet rather
// than dropping the object's brand.
function primAndObjSameSymbolBrand(x: TaggedStrB): TaggedStrB & TaggedObjA {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 7. Narrowing path (`TypeReadContext::intersection_`): `s === x` where `s: string`
// and `x: BrandedEmpty` retains `[sym]: never` on `s`.
function narrowStringAgainstBrandedEmpty(
  s: string,
  x: BrandedEmpty,
): BrandedEmpty {
  if (s === x) {
    return s;
  }
  return x;
}
