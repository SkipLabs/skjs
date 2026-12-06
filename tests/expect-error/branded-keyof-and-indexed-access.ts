// Regression tests (#76): `keyof` and indexed access (`T[K]`) on branded
// primitives must preserve brand properties (`clause.brands`) rather than
// silently dropping them to the unbranded boxed primitive.

declare const brand: unique symbol;
type BrandedStr = string & { readonly __brand: "user" };
type BrandedNumKey = number & { readonly 0: "zero" };
type BrandedSym = string & { readonly [brand]: "sym" };
type BrandedNum = number & { readonly __brand: "user" };

// 1. `keyof` on branded primitives preserves `clause.brands` alongside boxed keys.
export function testKeyofBrandedStr(): keyof BrandedStr {
  return "__brand";
}

export function testKeyofBrandedStrBoxed(): keyof BrandedStr {
  return "length";
}

export function testKeyofBrandedNumKey(): keyof BrandedNumKey {
  return 0;
}

export function testKeyofBrandedNumKeyStr(): keyof BrandedNumKey {
  return "0";
}

export function testKeyofBrandedSym(): keyof BrandedSym {
  return brand;
}

// Union of two branded primitives sharing `__brand` preserves `"__brand"`.
export function testKeyofBrandedUnionShared(): keyof (BrandedStr | BrandedNum) {
  return "__brand";
}

// Union of branded and unbranded string does NOT guarantee `"__brand"`.
export function testKeyofBrandedUnionUnbranded(): keyof (BrandedStr | string) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "__brand";
}

// 2. Indexed access `T[K]` on branded primitives currently ignores
// `clause.brands`, rejecting brand property lookups with TS2339.
type BrandedOpt = string & { readonly __brand?: "opt" };

// @skjs-expect-error Property '__brand' does not exist on this type
type BrandVal = BrandedStr["__brand"];
// @skjs-expect-error Property '__brand' does not exist on this type
type BrandOptVal = BrandedOpt["__brand"];
// @skjs-expect-error This symbol property does not exist on this type
type BrandSymVal = BrandedSym[typeof brand];

export function testIndexedBranded(
  _a: BrandVal,
  _b: BrandOptVal,
  _c: BrandSymVal,
): void {
  void _a;
  void _b;
  void _c;
}
