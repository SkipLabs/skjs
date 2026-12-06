// Follow-up to SkipLabs/skjs#72 and #630:
// Primitive phantom branding must distribute across mixed primitive+object
// unions (e.g. `(string | { readonly a: number; boom(): void }) & { readonly __brand: "A" }`),
// multi-branch brand unions (`string & ({ readonly __brand: "A" } | { readonly __brand: "B" })`),
// and multi-clause generic brand unions (`string & (T | U)`).

type BrandA = string & { readonly __brand: "A" };
type BrandB = string & { readonly __brand: "B" };
type MixPrimObj = string | { readonly a: number; boom: () => void };

// 1. Mixed primitive + object union intersected with a primitive brand marker.
// Currently `string & { readonly __brand: "A" }` is dropped, unsoundly allowing `x.boom()`
// and rejecting `BrandA`.
function mixedPrimObjInterBrandCallsBoom(
  x: MixPrimObj & { readonly __brand: "A" },
): void {
  x.boom();
}

function brandInterMixedPrimObjCallsBoom(
  x: { readonly __brand: "A" } & MixPrimObj,
): void {
  x.boom();
}

function brandAAssignableToMixedInter(
  b: BrandA,
): MixPrimObj & { readonly __brand: "A" } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return b;
}

// 2. Primitive intersected with a multi-branch union of brand markers.
// Currently collapses to `never`, unsoundly assignable to `{ boom: () => void }`
// and rejecting `BrandA` / `BrandB`.
function primInterUnionOfBrands(
  x: string & ({ readonly __brand: "A" } | { readonly __brand: "B" }),
): { boom: () => void } {
  return x;
}

function brandAAssignableToUnionOfBrands(
  a: BrandA,
  b: BrandB,
): string & ({ readonly __brand: "A" } | { readonly __brand: "B" }) {
  if (Math.random() > 0.5) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return a;
  }
  return b;
}

// 3. Primitive intersected with brand marker | mutable object.
// Currently collapses to `never`.
function primInterBrandOrMutable(
  x: string & ({ readonly __brand: "A" } | { a: number }),
): { boom: () => void } {
  return x;
}

function brandAAssignableToBrandOrMutable(
  a: BrandA,
): string & ({ readonly __brand: "A" } | { a: number }) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return a;
}

// 4. Already-branded primitive intersected with a union of brands keeps the
// matching brand and drops the contradictory one.
// Currently collapses to `never`.
function brandedInterUnionOfBrands(
  x: BrandA & ({ readonly __brand: "A" } | { readonly __brand: "B" }),
): { boom: () => void } {
  return x;
}

// 5. Primitive intersected with multi-clause generic brand union (`string & (T | U)`).
// Currently collapses to `never`.
function primInterGenericBrandUnion<
  T extends { readonly __brand: "A" },
  U extends { readonly __brand: "B" },
>(x: string & (T | U)): { boom: () => void } {
  return x;
}

// 6. Preservation: runtime equality narrowing (`x === y`) must NOT synthesize
// phantom brands for `string` against a structural object `{ readonly __brand: "A" }`.
function narrowDoesNotSynthesizeBrand(
  x: MixPrimObj,
  y: { readonly __brand: "A" },
): void {
  if (x === y) {
    x.boom();
  }
}
