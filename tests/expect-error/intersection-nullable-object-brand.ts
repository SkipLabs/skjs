// Follow-up to SkipLabs/skjs#72 and #1259:
// Intersecting a nullable or mixed primitive+object union with an uninhabited
// unique-symbol object-brand marker (`{ readonly [sym]: never }`) must drop
// nullish units and attach the phantom brand to both object and boxable
// primitive branches instead of falling back to a structural `[sym]: never`
// field.

declare const sym: unique symbol;
declare const sym2: unique symbol;

type ObjBrand = { readonly [sym]: never };
type BrandedObj = { readonly a: number } & ObjBrand;
type BrandedStr = string & ObjBrand;

// 1. `({ readonly a: number } | null) & ObjBrand` must equal `BrandedObj`.
// Currently `intersectObjectWithBrand` bails on `null`, producing a structural
// `[typeof sym]: never` field instead of a phantom brand.
function brandedObjToNullableInter(
  x: BrandedObj,
): ({ readonly a: number } | null) & ObjBrand {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function nullableInterToBrandedObj(
  x: ({ readonly a: number } | null) & ObjBrand,
): BrandedObj {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Soundness: phantom brand property must NOT be readable (currently leaks `never`,
// which is unsoundly assignable to `{ boom: () => void }`).
function readPhantomBrandOnNullableInter(
  x: ({ readonly a: number } | null) & ObjBrand,
): { boom: () => void } {
  return x[sym];
}

// 2. `({ readonly a: number } | undefined) & ObjBrand` drops `undefined` and
// attaches the phantom brand.
function brandedObjToUndefInter(
  x: BrandedObj,
): ({ readonly a: number } | undefined) & ObjBrand {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 3. `(T | null) & ObjBrand` for `T extends { readonly a: number }` drops `null`
// and attaches the phantom brand to `T`.
function genericNullableObjBrand<T extends { readonly a: number }>(
  x: T & ObjBrand,
): (T | null) & ObjBrand {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 4. `(string | { readonly a: number } | null) & ObjBrand` drops `null` and
// attaches the phantom brand to both `string` and `{ readonly a: number }`.
function mixedPrimObjNullInterObjBrand(
  s: BrandedStr,
  o: BrandedObj,
): (string | { readonly a: number } | null) & ObjBrand {
  if (Math.random() > 0.5) {
    return s;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o;
}

// 5. Preservation: combining two standalone object-brand markers still merges
// them into a combined marker usable on objects.
type CombinedBrand = { readonly [sym]: never } & { readonly [sym2]: never };
type DoubleBranded = { readonly a: number } & CombinedBrand;
function combinedBrandWorks(x: DoubleBranded): BrandedObj {
  return x;
}
