///////////////////////////////////////////////////////////////////////////////
// Pinning tests for indexed access type (`T[K]`) approximations (#76):
//   1. `T[number]` on unions with non-indexed / nullish / primitive members
//   2. `T[number]` on synthetic object-literal indexes and never-valued indexes
//   3. `T[number]` on optional numeric-named fields (`{ 0?: string }[number]`)
//   4. `never[number]` / `never[string]` / `never[symbol]`
//   5. `T[string]` / `T[symbol]` / `T[unique symbol]`
//   6. `T[number]` on `readonly []` (empty tuple) and `readonly never[]`
///////////////////////////////////////////////////////////////////////////////

// 1. T[number] on unions containing non-indexed members (null, undefined,
//    void, plain object, non-string primitive).
//    Currently SKJS silently drops the non-indexed union members and returns
//    `number` (or `string | undefined`), instead of rejecting with a missing
//    index signature error.
type ArrayOrNull = (number[] | null)[number];
type ArrayOrUndefined = (number[] | undefined)[number];
type ArrayOrVoid = (number[] | void)[number];
type ArrayOrPlainObj = (number[] | { a: string })[number];
type ArrayOrBool = (number[] | boolean)[number];
type StringOrNull = (string | null)[number];

function pinDroppedUnionMembers(
  a: ArrayOrNull,
  b: ArrayOrUndefined,
  c: ArrayOrVoid,
  d: ArrayOrPlainObj,
  e: ArrayOrBool,
  f: StringOrNull,
): void {
  const n1: number = a;
  const n2: number = b;
  const n3: number = c;
  const n4: number = d;
  const n5: number = e;
  const s1: string | undefined = f;
  void n1;
  void n2;
  void n3;
  void n4;
  void n5;
  void s1;
}

// 2. T[number] on never-valued index signatures (Closed<T> and intersected
//    incompatible indexes) and on synthetic object-literal indexes.
//    Currently SKJS silently evaluates `Closed<{ a: number }>[number]` and
//    `({ [k: string]: number } & { [k: string]: string })[number]` to `never`
//    (laundering values into any type), and evaluates `(typeof lit)[number]`
//    via the synthetic index to `1` instead of rejecting.
type ClosedObj = Closed<{ a: number }>;
type ClosedNum = ClosedObj[number];
type NeverIdx = { [k: string]: number } & { [k: string]: string };
type NeverIdxNum = NeverIdx[number];

function pinNeverIndexLaundering(c: ClosedNum, n: NeverIdxNum): string {
  const s1: string = c;
  const s2: string = n;
  void s1;
  return s2;
}

function pinSyntheticObjectLiteralIndex(): void {
  const lit = { a: 1 };
  const x: (typeof lit)[number] = 1;
  void x;
}

// 3. T[number] on an optional numeric-named field drops `| undefined` today
//    (and an unindexed plain object `{ 0?: string }` has no number index).
type OptNumField = { 0?: string; [k: number]: string | undefined };
type OptNumFieldElem = OptNumField[number];
type OptNumOnly = { 0?: string };
type OptNumOnlyElem = OptNumOnly[number];

function pinOptNumericField(a: OptNumFieldElem, b: OptNumOnlyElem): void {
  const s1: string | undefined = a;
  // Currently `OptNumOnlyElem` is `string` (missing `| undefined` AND accepted
  // despite lacking an index signature).
  const s2: string = b;
  void s1;
  void s2;
}

// 4. `never[K]` for general index keys (`number`, `string`, `symbol`) and
//    literal keys. Currently `never["a"]` is `never`, while `never[number]`
//    is rejected with SKJS9021 instead of returning `never`.
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type NeverNum = never[number];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type NeverStr = never[string];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type NeverSym = never[symbol];
type NeverLit = never["a"];

function pinNeverLit(x: NeverLit): number {
  return x;
}

// 5. General `T[string]`, `T[symbol]`, and unique-symbol `T[typeof sym]`
//    indexed access types. Currently rejected with SKJS9021.
type StrDict = { [k: string]: number };
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type StrDictVal = StrDict[string];

type DualDict = { [k: string]: number | string; [k: number]: number };
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type DualDictStr = DualDict[string];
type DualDictNum = DualDict[number];

function pinDualDictNum(x: DualDictNum): number {
  return x;
}

type FieldAndStrIdx = { a: boolean; [k: string]: number };
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type FieldAndStrIdxVal = FieldAndStrIdx[string];

declare const symA: unique symbol;
declare const symB: unique symbol;
type SymDict = { [symA]: number; [symB]?: string; [k: symbol]: boolean };
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type SymDictA = SymDict[typeof symA];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type SymDictB = SymDict[typeof symB];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type SymDictAll = SymDict[symbol];

// 6. Invalid key types and missing indexes on `T[string]` / `T[symbol]` /
//    `unknown[K]`.
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type NoStrIdx = { a: number }[string];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type NoSymIdx = { a: number }[symbol];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type BadKeyBool = { a: number }[boolean];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type BadKeyUnknown = { a: number }[unknown];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type UnknownNum = unknown[number];
// @skjs-expect-error Indexed access types ('T[K]') are not yet supported by SKJS
type UnknownLit = unknown["a"];

// 7. Empty readonly tuple and never-array keep `never` cleanly.
type EmptyTupleElem = (readonly [])[number];
type NeverArrayElem = (readonly never[])[number];

function pinEmptyTupleAndNeverArray(
  a: EmptyTupleElem,
  b: NeverArrayElem,
): string {
  const s1: string = a;
  void s1;
  return b;
}
