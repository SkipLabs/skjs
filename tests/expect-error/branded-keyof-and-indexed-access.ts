// Regression tests (#76): `keyof` and indexed access (`T[K]`) on branded
// primitives must preserve brand properties (`clause.brands`) rather than
// silently dropping them to the unbranded boxed primitive.

declare const brand: unique symbol;
type BrandedStr = string & { readonly __brand: "user" };
type BrandedNumKey = number & { readonly 0: "zero" };
type BrandedSym = string & { readonly [brand]: "sym" };
type BrandedNum = number & { readonly __brand: "user" };

// 1. `keyof` on branded primitives currently drops `clause.brands`.
export function testKeyofBrandedStr(): keyof BrandedStr {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "__brand";
}

export function testKeyofBrandedStrBoxed(): keyof BrandedStr {
  return "length";
}

export function testKeyofBrandedNumKey(): keyof BrandedNumKey {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return 0;
}

export function testKeyofBrandedNumKeyStr(): keyof BrandedNumKey {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "0";
}

export function testKeyofBrandedSym(): keyof BrandedSym {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return brand;
}

// Union of two branded primitives sharing `__brand` preserves `"__brand"`.
export function testKeyofBrandedUnionShared(): keyof (BrandedStr | BrandedNum) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "__brand";
}

// Union of branded and unbranded string does NOT guarantee `"__brand"`.
export function testKeyofBrandedUnionUnbranded(): keyof (BrandedStr | string) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "__brand";
}
