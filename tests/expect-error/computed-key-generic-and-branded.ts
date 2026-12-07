// Pinning test (#76): computed property keys in type literals, interfaces, and
// object literals currently strip `clause.vars` and `clause.brands` via
// `getSTypes` / `concreteTypes`, silently accepting generic `K extends "a"` and
// branded `"a" & Brand` keys as plain literal `"a"` (tsc rejects all of these).

declare const brandSym: unique symbol;
type BrandedKey = "a" & { readonly [brandSym]: "b" };
declare const brandedKey: BrandedKey;

// Type literal with branded key: currently silently becomes `{ a: number }`.
type ObjWithBrandedKey = { [brandedKey]: number };

export function useBrandedTypeKey(x: ObjWithBrandedKey): number {
  return x.a;
}

// Type literal inside a generic function with `K extends "a"`: currently
// silently becomes `{ a: number }`.
export function genericTypeComputedKey<K extends "a">(k: K): { a: number } {
  const v: { [k]: number } = { a: 1 };
  return v;
}

// Object literal with branded key: currently silently typed as `{ a: number }`.
export function brandedObjectLiteralKey(): { a: number } {
  return { [brandedKey]: 1 };
}

// Object literal with generic `K extends "a"`: currently silently typed as
// `{ a: number }`.
export function genericObjectLiteralKey<K extends "a">(k: K): { a: number } {
  return { [k]: 1 };
}

// Sanity: concrete literal and `unique symbol` computed keys still work.
const plainKey = "ok";
declare const symKey: unique symbol;
type ValidComputed = { [plainKey]: number; [symKey]: string };

export function validComputedKeys(n: number, s: string): ValidComputed {
  return { [plainKey]: n, [symKey]: s };
}
