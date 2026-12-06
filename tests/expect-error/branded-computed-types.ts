// Regression tests (#76): computed types that cannot represent branded
// primitive keys or interpolations must report an error instead of silently
// stripping `clause.brands` and widening to plain `string`/`number`/`symbol`.

declare const brand: unique symbol;
type UserId = string & { readonly [brand]: "UserId" };
type NumId = number & { readonly [brand]: "NumId" };
type SymId = symbol & { readonly [brand]: "SymId" };

// 1. Branded primitive index signatures must be rejected rather than silently
// stripping the brand and widening to `{ [k: string/number/symbol]: V }`.
// @skjs-expect-error Branded index signature key is not supported by SKJS
type BrandedStringIdx = { [k: UserId]: number };
// @skjs-expect-error Branded index signature key is not supported by SKJS
type BrandedNumberIdx = { [k: NumId]: string };
// @skjs-expect-error Branded index signature key is not supported by SKJS
type BrandedSymbolIdx = { [k: SymId]: boolean };

// Branded literal or non-indexable union still reports TS1268 (matching tsc).
type BrandedLit = "a" & { readonly [brand]: "A" };
// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type BrandedLitIdx = { [k: BrandedLit]: number };
// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type BrandedWithBoolIdx = { [k: UserId | boolean]: number };

export function testBrandedIndexLit(): BrandedStringIdx {
  return { plain: 1 };
}

export function testBrandedIndexRead(
  obj: BrandedStringIdx,
): number | undefined {
  return obj["plain"];
}

export function testBrandedNumberIndex(
  obj: BrandedNumberIdx,
): string | undefined {
  return obj[0];
}

export function testBrandedSymbolIndex(
  obj: BrandedSymbolIdx,
  s: symbol,
): boolean | undefined {
  return obj[s];
}

export function testBrandedInvalidIndexes(
  _a: BrandedLitIdx,
  _b: BrandedWithBoolIdx,
): void {
  void _a;
  void _b;
}

// 2. Branded primitive mapped-type keys currently strip `clause.brands` in
// `TEnv::mappedKeyFrom` and silently widen to plain string/number/literal keys.
type BrandedMapped = { [K in UserId]: number };
type BrandedRecord = Record<UserId, number>;
type BrandedLitMapped = { [K in BrandedLit]: number };
type BrandedNumMapped = { [K in NumId]: string };

export function testBrandedMapped(): BrandedMapped {
  return { plain: 1 };
}

export function testBrandedRecord(r: BrandedRecord): number | undefined {
  return r["plain"];
}

export function testBrandedLitMapped(m: BrandedLitMapped): number {
  return m.a;
}

export function testBrandedNumMapped(m: BrandedNumMapped): string | undefined {
  return m[0];
}
