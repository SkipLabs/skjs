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

// 2. Branded primitive mapped-type keys must be rejected rather than silently
// stripping `clause.brands` in `TEnv::mappedKeyFrom`.
// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
type BrandedMapped = { [K in UserId]: number };
type BrandedRecord = Record<UserId, number>;
// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
type BrandedLitMapped = { [K in BrandedLit]: number };
// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
type BrandedNumMapped = { [K in NumId]: string };

// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
export function testBrandedMapped(): BrandedMapped {
  return { plain: 1 };
}

// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
export function testBrandedRecord(r: BrandedRecord): number | undefined {
  // @skjs-expect-error Property 'plain' does not exist on this type
  return r["plain"];
}

// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
export function testBrandedLitMapped(m: BrandedLitMapped): number {
  // @skjs-expect-error Property 'a' does not exist on this type
  return m.a;
}

// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
export function testBrandedNumMapped(m: BrandedNumMapped): string | undefined {
  // @skjs-expect-error Property '0' does not exist on this type
  return m[0];
}

// 3. Branded primitives in template literal types must be rejected rather than
// silently stripping `clause.brands` in `TEnv::templateHoleFrom`.
type BrandedPat = `#${string}` & { readonly [brand]: "Pat" };
// @skjs-expect-error Branded primitive in template literal type is not supported by SKJS
type BrandedTemplate = `${UserId}`;
// @skjs-expect-error Branded primitive in template literal type is not supported by SKJS
type BrandedPrefixStrTemplate = `id_${UserId}`;
// @skjs-expect-error Branded primitive in template literal type is not supported by SKJS
type BrandedNumTemplate = `${NumId}`;
// @skjs-expect-error Branded primitive in template literal type is not supported by SKJS
type BrandedLitTemplate = `${BrandedLit}`;
// @skjs-expect-error Branded primitive in template literal type is not supported by SKJS
type BrandedPrefixLitTemplate = `id_${BrandedLit}`;
// @skjs-expect-error Branded primitive in template literal type is not supported by SKJS
type BrandedPatTemplate = `${BrandedPat}`;
// Plain `string` absorbs a branded string sibling (`${string | UserId}` is `string` in tsc).
type BrandedUnionWithString = `${string | UserId}`;
// Non-stringifiable branded primitive (`symbol & Brand`) still gets TS2322.
// @skjs-expect-error Type 'SymId' is not assignable to type 'string | number | bigint | boolean | null | undefined'
type BrandedSymTemplate = `${SymId}`;

export function testBrandedTemplate(): BrandedTemplate {
  return "plain";
}

export function testBrandedPrefixStrTemplate(): BrandedPrefixStrTemplate {
  return "id_plain";
}

export function testBrandedNumTemplate(): BrandedNumTemplate {
  return "123";
}

export function testBrandedLitTemplate(): BrandedLitTemplate {
  return "a";
}

export function testBrandedPrefixLitTemplate(): BrandedPrefixLitTemplate {
  return "id_a";
}

export function testBrandedPatTemplate(): BrandedPatTemplate {
  return "#abc";
}

export function testBrandedUnionWithString(): BrandedUnionWithString {
  return "plain";
}

export function testBrandedSymTemplate(_x: BrandedSymTemplate): void {
  void _x;
}
