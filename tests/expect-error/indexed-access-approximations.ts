///////////////////////////////////////////////////////////////////////////////
// Tests for indexed access type (`T[K]`) accuracy and soundness (#76):
//   1. `T[number]` on unions with non-indexed / nullish / primitive members
//   2. `T[number]` on synthetic object-literal indexes and never-valued indexes
//   3. `T[number]` on optional numeric-named fields (`{ 0?: string }[number]`)
//   4. `never[number]` / `never[string]` / `never[symbol]`
//   5. `T[string]` / `T[symbol]` / `T[unique symbol]`
//   6. Invalid key types and missing index signatures on `T[K]`
//   7. `T[number]` on `readonly []` (empty tuple) and `readonly never[]`
///////////////////////////////////////////////////////////////////////////////

// 1. T[number] on unions containing non-indexed members (null, undefined,
//    void, plain object, non-string primitive) is rejected rather than
//    silently dropping the non-indexed union members.
// @ts-expect-error This type has no matching index signature for type 'number'
type ArrayOrNull = (number[] | null)[number];
// @ts-expect-error This type has no matching index signature for type 'number'
type ArrayOrUndefined = (number[] | undefined)[number];
// @ts-expect-error This type has no matching index signature for type 'number'
type ArrayOrVoid = (number[] | void)[number];
// @ts-expect-error This type has no matching index signature for type 'number'
type ArrayOrPlainObj = (number[] | { a: string })[number];
// @ts-expect-error This type has no matching index signature for type 'number'
type ArrayOrBool = (number[] | boolean)[number];
// @ts-expect-error This type has no matching index signature for type 'number'
type StringOrNull = (string | null)[number];

// 2. T[number] on never-valued index signatures (Closed<T> and intersected
//    incompatible indexes) and on synthetic object-literal indexes is rejected
//    rather than silently collapsing to `never` or leaking synthetic indexes.
type ClosedObj = Closed<{ a: number }>;
// @skjs-expect-error This type has no matching index signature for type 'number'
type ClosedNum = ClosedObj[number];
type NeverIdx = { readonly [k: string]: number } & {
  readonly [k: string]: string;
};
// @skjs-expect-error This type has no matching index signature for type 'number'
type NeverIdxNum = NeverIdx[number];
// @skjs-expect-error This type has no matching index signature for type 'string'
type NeverIdxStr = NeverIdx[string];

function rejectSyntheticObjectLiteralIndex(): void {
  const lit = { a: 1 };
  // @ts-expect-error This type has no matching index signature for type 'number'
  const x: (typeof lit)[number] = 1;
  void x;
}

// 3. T[number] on an optional numeric-named field preserves `| undefined`,
//    while an unindexed plain object `{ 0?: string }` is rejected.
type OptNumField = { 0?: string; [k: number]: number };
type OptNumFieldElem = OptNumField[number];
type OptNumOnly = { 0?: string };
// @ts-expect-error This type has no matching index signature for type 'number'
type OptNumOnlyElem = OptNumOnly[number];

function checkOptNumericField(a: OptNumFieldElem): void {
  const s1: string | number | undefined = a;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const s2: string | number = a;
  void s1;
  void s2;
}

// 4. `never[K]` for general index keys (`number`, `string`, `symbol`) and
//    literal keys accurately returns `never`.
type NeverNum = never[number];
type NeverStr = never[string];
type NeverSym = never[symbol];
type NeverLit = never["a"];

function checkNeverIndexed(
  a: NeverNum,
  b: NeverStr,
  c: NeverSym,
  d: NeverLit,
): number {
  const n1: number = a;
  const n2: number = b;
  const n3: number = c;
  void n1;
  void n2;
  void n3;
  return d;
}

// 5. General `T[string]`, `T[symbol]`, and unique-symbol `T[typeof sym]`
//    indexed access types resolve accurately (including declared fields and
//    dual string+number index signatures).
type StrDict = { [k: string]: number };
type StrDictVal = StrDict[string];

type DualDict = { [k: string]: number | string; [k: number]: number };
type DualDictStr = DualDict[string];
type DualDictNum = DualDict[number];

function checkDictIndexed(a: StrDictVal, b: DualDictStr, c: DualDictNum): void {
  const n1: number = a;
  const ns: number | string = b;
  const n2: number = c;
  // @ts-expect-error Type of value is not assignable to the variable's type annotation
  const bad: string = c;
  void n1;
  void ns;
  void n2;
  void bad;
}

type FieldAndStrIdx = { a: boolean; [k: string]: number };
type FieldAndStrIdxVal = FieldAndStrIdx[string];

function checkFieldAndStrIdx(x: FieldAndStrIdxVal): void {
  const bn: boolean | number = x;
  // Soundness: a general string key may hit declared field `a: boolean`.
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: number = x;
  void bn;
  void bad;
}

declare const symA: unique symbol;
declare const symB: unique symbol;
type SymDict = { [symA]: number; [symB]?: string; [k: symbol]: boolean };
type SymDictA = SymDict[typeof symA];
type SymDictB = SymDict[typeof symB];
type SymDictAll = SymDict[symbol];

function checkSymDictIndexed(a: SymDictA, b: SymDictB, all: SymDictAll): void {
  const n: number = a;
  const su: string | undefined = b;
  const u: number | string | boolean | undefined = all;
  // @ts-expect-error Type of value is not assignable to the variable's type annotation
  const badB: string = b;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badAll: boolean = all;
  void n;
  void su;
  void u;
  void badB;
  void badAll;
}

// 6. Invalid key types and missing indexes on `T[string]` / `T[symbol]` /
//    `unknown[K]`.
// @ts-expect-error This type has no matching index signature for type 'string'
type NoStrIdx = { a: number }[string];
// @ts-expect-error This type has no matching index signature for type 'symbol'
type NoSymIdx = { a: number }[symbol];
// @ts-expect-error This type cannot be used as an index
type BadKeyBool = { a: number }[boolean];
// @ts-expect-error This type cannot be used as an index
type BadKeyUnknown = { a: number }[unknown];
// @ts-expect-error This type has no matching index signature for type 'number'
type UnknownNum = unknown[number];
// @ts-expect-error Property 'a' does not exist on this type
type UnknownLit = unknown["a"];
// @ts-expect-error This symbol property does not exist on this type
type MissingSym = { a: number }[typeof symA];

// 7. Empty readonly tuple and never-array keep `never` cleanly.
type EmptyTupleElem = (readonly [])[number];
type NeverArrayElem = (readonly never[])[number];

function checkEmptyTupleAndNeverArray(
  a: EmptyTupleElem,
  b: NeverArrayElem,
): string {
  const s1: string = a;
  void s1;
  return b;
}
