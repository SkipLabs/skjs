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

// 2. Indexed access `T[K]` on branded primitives resolves `clause.brands`
// properties (including optionality and symbol keys), and homomorphic mapped
// types preserve `readonly` / `?` modifiers on brand properties.
type BrandedOpt = string & { readonly __brand?: "opt" };

type MyPick<T, K extends keyof T> = { [P in K]: T[P] };

type BrandVal = BrandedStr["__brand"];
type BrandOptVal = BrandedOpt["__brand"];
type BrandSymVal = BrandedSym[typeof brand];
type PickedBrandOpt = MyPick<BrandedOpt, "__brand">;

export function testBrandVal(): BrandVal {
  return "user";
}

export function testBrandValBad(): BrandVal {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "other";
}

export function testBrandOptVal(): void {
  const a: BrandOptVal = "opt";
  const b: BrandOptVal = undefined;
  void a;
  void b;
}

export function testBrandSymVal(): BrandSymVal {
  return "sym";
}

export function testBrandSymValBad(): BrandSymVal {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "other";
}

export function testPickedBrandOptOmitted(): PickedBrandOpt {
  return {};
}

export function testPickedBrandOptReadonly(p: PickedBrandOpt): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p.__brand = "opt";
}
