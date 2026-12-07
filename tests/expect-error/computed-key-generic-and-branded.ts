// Regression test (#76): computed property keys in type literals, interfaces,
// and object literals must NOT strip `clause.vars` or `clause.brands`.
// Generic `K extends "a"` and branded `"a" & Brand` keys are rejected with
// TS1170 instead of silently collapsing to plain literal `"a"`.

declare const brandSym: unique symbol;
type BrandedKey = "a" & { readonly [brandSym]: "b" };
declare const brandedKey: BrandedKey;

// Type literal with branded key must be rejected (TS1170).
// @skjs-expect-error A computed property key must be a literal or a 'unique symbol'
type ObjWithBrandedKey = { [brandedKey]: number };

// Type literal inside a generic function with `K extends "a"` must be rejected.
export function genericTypeComputedKey<K extends "a">(k: K): void {
  // @skjs-expect-error A computed property key must be a literal or a 'unique symbol'
  const v: { [k]: number } = { a: 1 };
  void v;
}

// Object literal with branded key must be rejected (TS1170).
export function brandedObjectLiteralKey(): void {
  // @skjs-expect-error A computed property key must be a literal or a 'unique symbol'
  const o = { [brandedKey]: 1 };
  void o;
}

// Object literal with generic `K extends "a"` must be rejected (TS1170).
export function genericObjectLiteralKey<K extends "a">(k: K): void {
  // @skjs-expect-error A computed property key must be a literal or a 'unique symbol'
  const o = { [k]: 1 };
  void o;
}

// Sanity: concrete literal and `unique symbol` computed keys still work.
const plainKey = "ok";
declare const symKey: unique symbol;
type ValidComputed = { [plainKey]: number; [symKey]: string };

export function validComputedKeys(n: number, s: string): ValidComputed {
  return { [plainKey]: n, [symKey]: s };
}
