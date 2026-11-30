///////////////////////////////////////////////////////////////////////////////
// Test 1: Basic string index signature
///////////////////////////////////////////////////////////////////////////////

type StringIndex = { [k: string]: number };

function stringIndexBracketAccess(x: StringIndex): number | undefined {
  return x["a"];
}

function stringIndexDotAccess(x: StringIndex): number | undefined {
  return x.a;
}

function stringIndexBracketMissUndefined(x: StringIndex): number {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x["a"];
}

function stringIndexDotMissUndefined(x: StringIndex): number {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.a;
}

///////////////////////////////////////////////////////////////////////////////
// Test 2: Basic number index signature
///////////////////////////////////////////////////////////////////////////////

type NumberIndex = { [k: number]: string };

function numberIndexBracketAccess(x: NumberIndex): string | undefined {
  return x[0];
}

function numberIndexBracketMissUndefined(x: NumberIndex): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x[0];
}

///////////////////////////////////////////////////////////////////////////////
// Test 3: Symbol index signature
///////////////////////////////////////////////////////////////////////////////

type SymbolIndex = { [k: symbol]: boolean };

// A general `symbol` key resolves through the symbol index, like a non-literal
// string/number key through its own index (see Test 27 for the field union).
function symbolIndexBracketAccess(x: SymbolIndex): boolean | undefined {
  const s: symbol = Symbol("key");
  return x[s];
}

///////////////////////////////////////////////////////////////////////////////
// Test 4: Mixed named fields and string index
///////////////////////////////////////////////////////////////////////////////

type MixedStringIndex = { name: string; [k: string]: string | number };

// Readonly: no setter check, getter passes (string <: string | number)
type MixedStringIndexReadonly = {
  readonly name: string;
  readonly [k: string]: string | number;
};

function mixedReadonlyNamedFieldDot(x: MixedStringIndexReadonly): string {
  return x.name;
}

function mixedReadonlyNamedFieldBracket(x: MixedStringIndexReadonly): string {
  return x["name"];
}

function mixedReadonlyIndexAccess(
  x: MixedStringIndexReadonly,
): string | number | undefined {
  return x["other"];
}

function mixedNamedFieldDot(x: MixedStringIndex): string {
  return x.name;
}

function mixedNamedFieldBracket(x: MixedStringIndex): string {
  return x["name"];
}

function mixedIndexAccess(x: MixedStringIndex): string | number | undefined {
  return x["other"];
}

///////////////////////////////////////////////////////////////////////////////
// Test 5: Mixed named fields and number index
///////////////////////////////////////////////////////////////////////////////

type MixedNumberIndex = { name: string; [k: number]: boolean };

function mixedNumberNamedFieldDot(x: MixedNumberIndex): string {
  return x.name;
}

function mixedNumberIndexAccess(x: MixedNumberIndex): boolean | undefined {
  return x[0];
}

function mixedNumberIndexMissUndefined(x: MixedNumberIndex): boolean {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x[0];
}

///////////////////////////////////////////////////////////////////////////////
// Test 6: Assignability — object literal to indexed type
///////////////////////////////////////////////////////////////////////////////

function assignObjectToStringIndex(): void {
  const x: StringIndex = { a: 1, b: 2 };
}

function assignBadObjectToStringIndex(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: StringIndex = { a: 1, b: "oops" };
}

///////////////////////////////////////////////////////////////////////////////
// Test 7: Assignability — indexed type to object with optional fields
///////////////////////////////////////////////////////////////////////////////

function assignStringIndexToOptional(x: StringIndex): { a?: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function constructIndexedOwnField(source: { readonly [key: string]: number }): {
  readonly value?: number;
} {
  const value = source.value;
  if (value !== undefined) return { value };
  return {};
}

///////////////////////////////////////////////////////////////////////////////
// Test 8: Bracket assignment on indexed type
///////////////////////////////////////////////////////////////////////////////

function bracketAssignOnStringIndex(x: StringIndex): void {
  x["newKey"] = 42;
}

function bracketAssignOnNumberIndex(x: NumberIndex): void {
  x[99] = "hello";
}

///////////////////////////////////////////////////////////////////////////////
// Test 9: for-in with indexed object
///////////////////////////////////////////////////////////////////////////////

function forInStringIndex(x: StringIndex): void {
  for (const k in x) {
    const s: string = k;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Test 10: for-of on indexed object should fail
///////////////////////////////////////////////////////////////////////////////

function forOfStringIndex(x: StringIndex): void {
  // @skjs-expect-error Type is not iterable in a 'for-of loop'
  for (const v of x) {
    console.log(v);
  }
}

///////////////////////////////////////////////////////////////////////////////
// Test 11: keyof indexed type
///////////////////////////////////////////////////////////////////////////////

const koString: keyof StringIndex = "anything";
const koNumber: keyof NumberIndex = 42;

///////////////////////////////////////////////////////////////////////////////
// Test 12: StringRecord<V> utility type
///////////////////////////////////////////////////////////////////////////////

function stringRecordAccess(x: StringRecord<number>): number | undefined {
  return x["key"];
}

function assignStringRecordToStringIndex(x: StringRecord<number>): StringIndex {
  return x;
}

function assignStringIndexToStringRecord(x: StringIndex): StringRecord<number> {
  return x;
}

///////////////////////////////////////////////////////////////////////////////
// Test 13: Index signature in interface
///////////////////////////////////////////////////////////////////////////////

interface StringIndexed {
  [k: string]: number;
}

function interfaceIndexAccess(x: StringIndexed): number | undefined {
  return x["key"];
}

///////////////////////////////////////////////////////////////////////////////
// Test 13: Nested index signatures
///////////////////////////////////////////////////////////////////////////////

type NestedIndex = { [k: string]: { [j: string]: number } };

function nestedIndexAccess(
  x: NestedIndex,
): { [j: string]: number } | undefined {
  return x["outer"];
}

///////////////////////////////////////////////////////////////////////////////
// Test 14: Index signature with union value type
///////////////////////////////////////////////////////////////////////////////

type UnionValueIndex = { [k: string]: number | string };

function unionValueIndexAccess(
  x: UnionValueIndex,
): number | string | undefined {
  return x["key"];
}

///////////////////////////////////////////////////////////////////////////////
// Test 15: Recursive type with index signature
///////////////////////////////////////////////////////////////////////////////

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function jsonAccess(x: Json): void {
  if (typeof x === "object" && x !== null && !Array.isArray(x)) {
    const val: Json | undefined = x["key"];
  }
}

///////////////////////////////////////////////////////////////////////////////
// Test 16: Index access with dynamic key
///////////////////////////////////////////////////////////////////////////////

function dynamicStringKey(x: StringIndex, key: string): number | undefined {
  return x[key];
}

function dynamicNumberKey(x: NumberIndex, key: number): string | undefined {
  return x[key];
}

///////////////////////////////////////////////////////////////////////////////
// Test 17: Invalid index key (wrong type of key used to access)
///////////////////////////////////////////////////////////////////////////////

function numberKeyOnStringIndex(x: StringIndex): number | undefined {
  return x[42];
}

function stringKeyOnNumberIndex(x: NumberIndex): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  const v = x["name"];
}

// "Infinity" / "-Infinity" / "NaN" are numeric property names a number key can
// produce (e.g. String(Infinity) === "Infinity"), so a string-literal access
// with one of them resolves through the number index, like in TypeScript.
function nonFiniteStringLiteralOnNumberIndex(
  x: NumberIndex,
): string | undefined {
  const a = x["Infinity"];
  const b = x["-Infinity"];
  return x["NaN"];
}

///////////////////////////////////////////////////////////////////////////////
// Test 18: Valid union key types
///////////////////////////////////////////////////////////////////////////////

type StringOrNumberIndex = { [k: string | number]: number };

function stringOrNumberIndexWithString(
  x: StringOrNumberIndex,
): number | undefined {
  return x["a"];
}

function stringOrNumberIndexWithNumber(
  x: StringOrNumberIndex,
): number | undefined {
  return x[42];
}

type AllKeysIndex = { [k: string | number | symbol]: number };

///////////////////////////////////////////////////////////////////////////////
// Test 19: Type alias as index key type
///////////////////////////////////////////////////////////////////////////////

type MyString = string;
type AliasIndex = { [k: MyString]: number };

function aliasIndexAccess(x: AliasIndex): number | undefined {
  return x["key"];
}

///////////////////////////////////////////////////////////////////////////////
// Test 20: Invalid key types (all rejected)
///////////////////////////////////////////////////////////////////////////////

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type NeverIndex = { [k: never]: number };

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type BooleanIndex = { [k: boolean]: number };

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type NullIndex = { [k: null]: number };

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type UndefinedIndex = { [k: undefined]: number };

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type StringOrBoolIndex = { [k: string | boolean]: number };

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type ObjectIndex = { [k: object]: number };

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type LiteralIndex = { [k: "a" | "b"]: number };

// @skjs-expect-error An index signature parameter type cannot be a literal type or generic type. Consider using a mapped object type instead.
type GenericIndex<K> = { [k: K]: number };

///////////////////////////////////////////////////////////////////////////////
// Test 21: Cross-key-kind index assignability
///////////////////////////////////////////////////////////////////////////////

interface StringIdxNum {
  [key: string]: number;
}
interface NumberIdxNum {
  [key: number]: number;
}

// TS: number-indexed NOT assignable to string-indexed (missing string index)
function numIdxToStrIdx(n: NumberIdxNum): StringIdxNum {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return n;
}

// TS: string-indexed IS assignable to number-indexed
function strIdxToNumIdx(s: StringIdxNum): NumberIdxNum {
  return s;
}

///////////////////////////////////////////////////////////////////////////////
// Test 22: Value type widening in cross-kind assignability
///////////////////////////////////////////////////////////////////////////////

interface StringIdxWide {
  [key: string]: number | string;
}

// Narrow value type assignable to wide value type
function narrowToWide(s: StringIdxNum): StringIdxWide {
  // FIXME: TS accepts this (number is subtype of number | string)
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return s;
}

// Wide value type NOT assignable to narrow value type
function wideToNarrow(w: StringIdxWide): StringIdxNum {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return w;
}

///////////////////////////////////////////////////////////////////////////////
// Test 23: Field types must be compatible with index value types
///////////////////////////////////////////////////////////////////////////////

interface BadFieldIndex {
  [key: string]: number;
  x: string;
}

interface GoodFieldIndex {
  [key: string]: number;
  x: number;
}

interface BadDualIdx {
  [key: string]: string;
  [key: number]: number;
}

interface GoodDualIdx {
  [key: string]: number | string;
  [key: number]: number;
}

// Readonly: no setter check, getter passes (number <: number | string)
interface GoodDualIdxReadonly {
  readonly [key: string]: number | string;
  readonly [key: number]: number;
}

function goodDualIdxReadonlyString(
  x: GoodDualIdxReadonly,
): number | string | undefined {
  return x["key"];
}

function goodDualIdxReadonlyNumber(x: GoodDualIdxReadonly): number | undefined {
  return x[0];
}

// Numeric-named field must be compatible with number index
interface BadNumField {
  [key: number]: number;
  "0": string;
}

///////////////////////////////////////////////////////////////////////////////
// Test 24: Non-literal key reads union in the declared field types
//
// SKJS does not reject objects whose declared fields are incompatible with the
// index value type (TypeScript's TS2411 — see BadFieldIndex above). A
// non-literal key may resolve to such a field at runtime, so the read result
// must include the declared field types, not just the index value type. For
// objects that DO satisfy TS2411 the field types are subsumed by the index
// value type, so this is a no-op there.
///////////////////////////////////////////////////////////////////////////////

interface NonConformingStrIndex {
  [key: string]: boolean;
  a: number;
}

// A dynamic string key may hit `a`, so the read is `boolean | number`, not just
// `boolean` (plus `undefined` because the key might be absent).
function nonConformingDynamicStringKey(
  x: NonConformingStrIndex,
  k: string,
): boolean | number | undefined {
  return x[k];
}

// `boolean | undefined` alone is too narrow: it drops `number` from `a`.
function nonConformingDynamicStringKeyTooNarrow(
  x: NonConformingStrIndex,
  k: string,
): boolean | undefined {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x[k];
}

// A specific literal that names no declared field can only hit the index, so
// the declared field type must NOT leak in.
function nonConformingLiteralMissOnlyIndex(
  x: NonConformingStrIndex,
): boolean | undefined {
  return x["zzz"];
}

// A literal that names the declared field reads exactly that field's type.
function nonConformingLiteralHitsNamedField(x: NonConformingStrIndex): number {
  return x["a"];
}

interface NonConformingNumIndex {
  [key: number]: boolean;
  0: string;
  a: number;
}

// A dynamic number key reaches the numeric-named field `0` (`string`) but never
// the non-numeric field `a` — so the read is `boolean | string`, not
// `boolean | number | string`. (Returning the exact type pins the exclusion of
// `a`: were `number` included, this would be too narrow and error.)
function nonConformingDynamicNumberKey(
  x: NonConformingNumIndex,
  k: number,
): boolean | string | undefined {
  return x[k];
}

// A conforming object (satisfies TS2411): the field type is subsumed by the
// index value type, so unioning it in is a no-op — the read stays `number`.
interface ConformingStrIndex {
  [key: string]: number;
  a: 1;
}

function conformingDynamicStringKey(
  x: ConformingStrIndex,
  k: string,
): number | undefined {
  return x[k];
}

// A dynamic number key can be Infinity / -Infinity / NaN at runtime (e.g.
// String(Infinity) === "Infinity"), so a field with one of those names is
// reachable by a number key and its type must be unioned in (here `bigint`),
// even though such names are not finite numeric strings.
interface NonFiniteNumKeyField {
  [key: string]: boolean;
  Infinity: bigint;
  "-Infinity": bigint;
  NaN: bigint;
}

function nonFiniteNumberKeyReachesField(
  x: NonFiniteNumKeyField,
  k: number,
): boolean | bigint | undefined {
  return x[k];
}

function nonFiniteNumberKeyTooNarrow(
  x: NonFiniteNumKeyField,
  k: number,
): boolean | undefined {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x[k];
}

///////////////////////////////////////////////////////////////////////////////
// Test 25: A named-field object TYPE is not assignable to an index signature it
// does not declare — SOUND, and deliberately stricter than TypeScript (which is
// unsound here).
//
// Object types are open under width subtyping: a value typed `{ 0: number }`
// may at runtime carry extra numeric-keyed properties of unrelated types (it
// could be a `{ 0: number; 5: string }`). Treating it as `{ [k: number]:
// number }` would then let `x[5]` be read as a `number` while holding a string.
// TypeScript permits this assignment and is unsound as a result; SKJS rejects
// it. The same applies to string indexes (`{ a: number }` is not assignable to
// `{ [k: string]: number }`). Object-literal *values* are still accepted,
// because SKJS checks every concrete field of a literal against the index value
// type (synthetic index, TType.sk). To use a named type as an indexed type, add
// an explicit index signature so all keys become a checked constraint.
//
// The rejection is uniform across finite-numeric, non-finite-numeric, and
// non-numeric field names — which is also why the `indexForFieldName`
// non-finite-name detail (TType.sk) is unobservable: every case below is
// rejected before it could matter.
///////////////////////////////////////////////////////////////////////////////

// Finite-numeric field, type compatible with the index value type — still
// rejected, because the source type may carry other numeric-keyed properties.
function numericFieldTypeToNumberIndex(x: { 0: number }): {
  [k: number]: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Non-finite numeric property name ("Infinity"): same soundness rejection.
function nonFiniteFieldTypeToNumberIndex(x: { Infinity: number }): {
  [k: number]: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Non-numeric field: rejected too — the source may still carry numeric-keyed
// properties of unrelated types that the number index would mistype.
function nonNumericFieldTypeToNumberIndex(x: { abc: string }): {
  [k: number]: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// String index, compatible field type: rejected for the same width-subtyping
// reason (the value may carry extra string-keyed properties of other types).
//
// The default-detail message must surface the actionable leaf reason —
// "Missing index signature" — rather than the mechanical probe artifact
// (`unknown` <: the index value type) that the synthetic-index check emits.
function namedFieldTypeToStringIndex(x: { a: number }): {
  [k: string]: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ a: number; }'
  // @skjs-expect-error-line3 is not assignable to type '{ [k: string]: number; }'
  // @skjs-expect-error-line4 Missing index signature 'k' in source type
  return x;
}

///////////////////////////////////////////////////////////////////////////////
// Test 26: Non-literal-key WRITES check the declared field setters too
//
// `x[k] = v` with a non-literal key must be valid for whichever field `k` could
// name at runtime, so the assigned value is checked against the intersection of
// the index setter and every reachable declared-field setter — the write
// counterpart of the Test 24 read union.
///////////////////////////////////////////////////////////////////////////////

// `k` could be "a" (a number field), so a boolean is not a valid write even
// though it satisfies the boolean index: number & boolean is never.
function writeNonConformingFieldRejected(
  x: { a: number; [k: string]: boolean },
  k: string,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[k] = true;
}

// Conforming object: the write must still satisfy the field type.
function writeConformingWrongType(
  x: { a: number; [k: string]: number },
  k: string,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[k] = "no";
}

function writeConformingOk(
  x: { a: number; [k: string]: number },
  k: string,
): void {
  x[k] = 5;
}

// Number key reaches the numeric-named field `0` (number & boolean = never)...
function writeNumberKeyReachesNumericField(
  x: { 0: number; [k: number]: boolean },
  n: number,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[n] = true;
}

// ...but a non-numeric field is unreachable by a number key, so the write only
// has to satisfy the index.
function writeNumberKeyIgnoresNonNumericField(
  x: { a: string; [k: number]: boolean },
  n: number,
): void {
  x[n] = true;
}

// A readonly field the key could name makes the write unsatisfiable (it might
// write through the readonly field). TypeScript accepts this (unsound).
function writeBlockedByReadonlyField(
  x: { readonly version: string; [k: string]: string },
  k: string,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[k] = "v";
}

// Plain index with no conflicting declared field: the write is unaffected.
function writePlainIndexOk(x: { [k: string]: number }, k: string): void {
  x[k] = 5;
}

///////////////////////////////////////////////////////////////////////////////
// Test 27: Symbol index + named symbol fields — read union / write intersect
//
// A general `symbol` key is the symbol counterpart of a non-literal string or
// number key (Tests 24/26): it could name any declared symbol field OR the
// symbol index, so reads union the field getters with the index getter and
// writes intersect the setters. A specific unique symbol is a literal key: it
// names exactly that field, or falls back to the symbol index.
///////////////////////////////////////////////////////////////////////////////

const symA: unique symbol = Symbol("a");
const symB: unique symbol = Symbol("b");

// Read via a general symbol unions the named field type with the index type.
function symGeneralReadUnionsField(
  x: { [symA]: number; [k: symbol]: boolean },
  s: symbol,
): number | boolean | undefined {
  return x[s];
}

// `boolean | undefined` alone is too narrow: it drops `number` from `symA`.
function symGeneralReadTooNarrow(
  x: { [symA]: number; [k: symbol]: boolean },
  s: symbol,
): boolean | undefined {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x[s];
}

// A unique symbol that names no declared field falls back to the symbol index.
function symUniqueNotFieldUsesIndex(x: {
  [symA]: number;
  [k: symbol]: boolean;
}): boolean | undefined {
  return x[symB];
}

// A unique symbol that IS a declared field reads exactly that field's type.
function symUniqueFieldExact(x: {
  [symA]: number;
  [k: symbol]: boolean;
}): number {
  return x[symA];
}

// Write via a general symbol must satisfy the index AND every reachable field
// setter: number & boolean = never, so the write is rejected.
function symGeneralWriteRejected(
  x: { [symA]: number; [k: symbol]: boolean },
  s: symbol,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[s] = true;
}

// A general symbol with no symbol index cannot be resolved (matches TS7053).
function symGeneralNoIndex(x: { [symA]: number }, s: symbol): void {
  // @skjs-expect-error Cannot index this type with a non-literal key: it has no index signature
  const v = x[s];
}

// Include both key kinds so the copy's open symbol index is not a separate error.
type CopyEntries = { [key: string]: number; [key: symbol]: unknown };

function reuseCopiedIndexContract(source: CopyEntries): number {
  const template = { ...source };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const alias: typeof template = source;
  if ("value" in alias) return { ...alias }.value;
  return 0;
}

function satisfyCopiedIndexContract(source: CopyEntries): number {
  const template = { ...source };
  const alias: typeof template = { ...source };
  if ("value" in alias) return { ...alias }.value;
  return 0;
}

///////////////////////////////////////////////////////////////////////////////
// Test 28: Dual string+number index signatures — non-literal string keys,
// non-finite numeric keys ("Infinity"/"-Infinity"/"NaN"), and `in` narrowing
///////////////////////////////////////////////////////////////////////////////

interface ParamsDictionary {
  [key: string]: string | string[];
  [key: number]: string;
}

// Dynamic string key write on a dual-indexed object: `k` can be a numeric
// string like "0", so writing `string[]` violates the `[key: number]: string`
// contract and must be rejected.
function dualDynamicStringWriteNarrowNum(p: ParamsDictionary, k: string): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p[k] = ["a"];
}

// Dynamic string key write whose value satisfies both the string and number
// index setters is sound.
function dualDynamicStringWriteOk(p: ParamsDictionary, k: string): void {
  p[k] = "a";
}

// Dynamic string key write when the number index is readonly: `k` can name a
// numeric key governed by the readonly number index, so the write is rejected.
function dualDynamicStringWriteReadonlyNum(
  p: { [key: string]: number; readonly [key: number]: number },
  k: string,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p[k] = 42;
}

// Dynamic string key write on a union where one branch has a narrower number
// index must be rejected.
function unionDualDynamicStringWrite(
  p: ParamsDictionary | { [key: string]: string | string[] },
  k: string,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p[k] = ["a"];
}

// Dynamic string key write when the number index is `never` must be rejected.
function dualDynamicStringWriteNeverNum(
  p: { [key: string]: number; [key: number]: never },
  k: string,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p[k] = 1;
}

// Dynamic string key read on a non-conforming dual-indexed object: `k` can be
// a numeric string like "0", so the read includes `number` from the number
// index.
function dualDynamicStringReadNonConformingTooNarrow(
  p: { [key: string]: boolean; [key: number]: number },
  k: string,
): boolean | undefined {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return p[k];
}

function dualDynamicStringReadNonConforming(
  p: { [key: string]: boolean; [key: number]: number },
  k: string,
): boolean | number | undefined {
  return p[k];
}

// Dynamic string key read on a union containing a non-conforming dual-indexed
// branch includes `number` from that branch's number index.
function unionDualDynamicStringReadNonConformingTooNarrow(
  p:
    | { [key: string]: boolean; [key: number]: number }
    | { [key: string]: boolean },
  k: string,
): boolean | undefined {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return p[k];
}

// Non-finite numeric string literals ("Infinity", "-Infinity", "NaN") are
// governed by the number index on a dual-indexed type (String(Infinity) ===
// "Infinity").
function dualInfinityRead(p: ParamsDictionary): string | undefined {
  const a: string | undefined = p["Infinity"];
  const b: string | undefined = p["-Infinity"];
  return p["NaN"];
}

function dualInfinityWrite(p: ParamsDictionary): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p["Infinity"] = ["a"];
}

function dualNegInfinityWrite(p: ParamsDictionary): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p["-Infinity"] = ["a"];
}

function dualNaNWrite(p: ParamsDictionary): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  p["NaN"] = ["a"];
}

function dualClosedInfinityToDual(x: Closed<{ readonly Infinity: string[] }>): {
  readonly [key: string]: string | string[];
  readonly [key: number]: string;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// `in` narrowing with numeric keys consults the number index (including
// non-finite numeric names), rather than always looking up `stringIndex`.
function inRefinesNumberIndexStringKey(x: { [k: number]: string }): string {
  if ("0" in x) {
    return x["0"];
  }
  return "";
}

function inRefinesNumberIndexNumKey(x: { [k: number]: string }): string {
  if (0 in x) {
    return x[0];
  }
  return "";
}

function inRefinesNumberIndexInfinity(x: { [k: number]: string }): string {
  if ("Infinity" in x) {
    return x["Infinity"];
  }
  return "";
}

function inRefinesDualIndexRead(p: ParamsDictionary): string {
  if ("0" in p) {
    return p["0"];
  }
  return "";
}

function inRefinesDualIndexInfinityRead(p: ParamsDictionary): string {
  if ("Infinity" in p) {
    return p["Infinity"];
  }
  return "";
}

function inRefinesDualIndexWrite(p: ParamsDictionary): void {
  if ("0" in p) {
    // @skjs-expect-error Type is not assignable to the assignment target's type
    p["0"] = ["a"];
  }
}

// Non-numeric key on a number-only index must stay unrefined (phantom).
function inNonNumericOnNumberIndex(x: { [k: number]: string }): string {
  if ("foo" in x) {
    // @skjs-expect-error Property 'foo' was confirmed present by `in` but its declaration is unknown — accessing it is unsafe (it could be private)
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x["foo"];
  }
  return "";
}

// ============================================================================
// Test 29: Mixed numeric / non-numeric string-literal union keys (#420)
// ============================================================================

type DualConforming = { [k: string]: string | number; [k: number]: number };
type DualNonConforming = { [k: string]: string; [k: number]: number };
type DualReadonlyNum = { [k: string]: string; readonly [k: number]: string };
type DualNeverNum = { [k: string]: string; [k: number]: never };
type DualNeverStr = { [k: string]: never; [k: number]: number };

// Conforming dual-indexed object: mixed reads union number + string indexes;
// mixed writes intersect them so string-only values are rejected.
function mixedDualConformingRead(
  obj: DualConforming,
  k: "0" | "foo",
  kInf: "Infinity" | "bar",
): string | number | undefined {
  const a: string | number | undefined = obj[k];
  return obj[kInf];
}

function mixedDualConformingWriteValid(
  obj: DualConforming,
  k: "0" | "foo",
  kInf: "Infinity" | "bar",
): void {
  obj[k] = 42;
  obj[kInf] = 42;
}

function mixedDualConformingWriteInvalid(
  obj: DualConforming,
  k: "0" | "foo",
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj[k] = "hello";
}

function mixedDualConformingWriteInfInvalid(
  obj: DualConforming,
  k: "Infinity" | "bar",
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj[k] = "hello";
}

// Non-conforming dual-indexed object: mixed reads must include BOTH indexes.
function mixedDualNonConformingRead(
  obj: DualNonConforming,
  k: "0" | "foo",
  kInf: "Infinity" | "bar",
): string | number | undefined {
  const a: string | number | undefined = obj[k];
  return obj[kInf];
}

function mixedDualNonConformingReadTooNarrow(
  obj: DualNonConforming,
  k: "0" | "foo",
): string | undefined {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return obj[k];
}

function mixedDualNonConformingReadInfTooNarrow(
  obj: DualNonConforming,
  k: "Infinity" | "bar",
): string | undefined {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return obj[k];
}

function mixedDualNonConformingWrite(
  obj: DualNonConforming,
  k: "0" | "foo",
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj[k] = "hello";
}

// Readonly number index: mixed reads succeed, mixed writes are rejected.
function mixedDualReadonlyNumRead(
  obj: DualReadonlyNum,
  k: "0" | "foo",
  kInf: "Infinity" | "bar",
): string | undefined {
  const a: string | undefined = obj[k];
  return obj[kInf];
}

function mixedDualReadonlyNumWrite(obj: DualReadonlyNum, k: "0" | "foo"): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj[k] = "hello";
}

function mixedDualReadonlyNumWriteInf(
  obj: DualReadonlyNum,
  k: "Infinity" | "bar",
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj[k] = "hello";
}

// Never number index on dual-indexed object: numeric string literals ("0",
// "Infinity", "-Infinity", "NaN") are governed by `[k: number]: never` and
// must NOT fall back to `stringIndex`!
function mixedDualNeverNumReadZero(obj: DualNeverNum): string | undefined {
  // @skjs-expect-error Property '0' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return obj["0"];
}

function mixedDualNeverNumReadInf(obj: DualNeverNum): string | undefined {
  // @skjs-expect-error Property 'Infinity' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return obj["Infinity"];
}

function mixedDualNeverNumReadDotInf(obj: DualNeverNum): string | undefined {
  // @skjs-expect-error Property 'Infinity' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return obj.Infinity;
}

function mixedDualNeverNumReadOptDotInf(
  obj: DualNeverNum | undefined,
): string | undefined {
  // @skjs-expect-error Property 'Infinity' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return obj?.Infinity;
}

function mixedDualNeverNumWriteZero(obj: DualNeverNum): void {
  // @skjs-expect-error Property '0' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  obj["0"] = "hello";
}

function mixedDualNeverNumWriteInf(obj: DualNeverNum): void {
  // @skjs-expect-error Property 'Infinity' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  obj["Infinity"] = "hello";
}

function mixedDualNeverNumWriteDotInf(obj: DualNeverNum): void {
  // @skjs-expect-error Property 'Infinity' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  obj.Infinity = "hello";
}

function mixedDualNeverNumMixedRead(
  obj: DualNeverNum,
  k: "0" | "foo",
): string | undefined {
  // @skjs-expect-error Property '0' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return obj[k];
}

function mixedDualNeverNumMixedReadInf(
  obj: DualNeverNum,
  k: "Infinity" | "bar",
): string | undefined {
  // @skjs-expect-error Property 'Infinity' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return obj[k];
}

function mixedDualNeverNumMixedWrite(obj: DualNeverNum, k: "0" | "foo"): void {
  // @skjs-expect-error Property '0' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  obj[k] = "hello";
}

function mixedDualNeverNumMixedWriteInf(
  obj: DualNeverNum,
  k: "Infinity" | "bar",
): void {
  // @skjs-expect-error Property 'Infinity' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  obj[k] = "hello";
}

function mixedDualNeverNumNumberLit(obj: DualNeverNum): void {
  // @skjs-expect-error Property '0' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  const v = obj[0];
}

// Named field "0" overrides `[k: number]: never`: mixed read succeeds and
// includes `boolean`, while mixed write is rejected (`boolean & string`).
function mixedDualNeverNumNamedZero(
  obj: { 0: boolean; [k: string]: string; [k: number]: never },
  k: "0" | "foo",
): boolean | string | undefined {
  return obj[k];
}

function mixedDualNeverNumNamedZeroWrite(
  obj: { 0: boolean; [k: string]: string; [k: number]: never },
  k: "0" | "foo",
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj[k] = "hello";
}

// Never string index on dual-indexed object: non-numeric literal "foo" is
// provably absent via `[k: string]: never`.
function mixedDualNeverStrReadFoo(obj: DualNeverStr): void {
  // @skjs-expect-error Property 'foo' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  const v = obj["foo"];
}

function mixedDualNeverStrMixedRead(obj: DualNeverStr, k: "0" | "foo"): void {
  // @skjs-expect-error Property 'foo' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  const v = obj[k];
}

// Number-only index (no string index) with mixed key rejects non-numeric "foo".
function mixedNumOnlyRead(obj: { [k: number]: number }, k: "0" | "foo"): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  const v = obj[k];
}

// Named field + number index: mixed key "a" | "0" consults both.
function mixedNamedAndNumRead(
  obj: { a: number; [k: number]: string },
  k: "a" | "0",
): number | string | undefined {
  return obj[k];
}

function mixedNamedAndNumWrite(
  obj: { a: number; [k: number]: string },
  k: "a" | "0",
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj[k] = "hello";
}

// Union of string-indexed and number-indexed objects: "0" works on both
// branches, while "0" | "foo" flags "foo" as missing on the number-only branch.
function mixedUnionReceiverZeroRead(
  obj: { [k: string]: string } | { [k: number]: number },
): string | number | undefined {
  return obj["0"];
}

function mixedUnionReceiverZeroWrite(
  obj: { [k: string]: string } | { [k: number]: number },
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  obj["0"] = "hello";
}

function mixedUnionReceiverMixedRead(
  obj: { [k: string]: string } | { [k: number]: number },
  k: "0" | "foo",
): void {
  // @skjs-expect-error Property 'foo' exists on some but not all members of the union type, so it may be absent
  const v = obj[k];
}

// Arrays and tuples with mixed string-literal union keys.
function mixedArrayValidRead(
  arr: number[],
  k: "0" | "length",
): number | undefined {
  return arr[k];
}

function mixedArrayInvalidRead(arr: number[], k: "0" | "foo"): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  const v = arr[k];
}

function mixedTupleValidRead(
  tup: [string, number],
  k: "0" | "length",
): string | number {
  return tup[k];
}

function mixedTupleInvalidRead(tup: [string, number], k: "0" | "foo"): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  const v = tup[k];
}

// Tuple out-of-bounds checks with string numeric literals and literal unions.
function mixedTupleOobStringLit(tup: [string, number]): void {
  // @skjs-expect-error Tuple index is out of bounds
  const v = tup["5"];
}

function mixedTupleOobStringUnion(
  tup: [string, number],
  k: "5" | "length",
): void {
  // @skjs-expect-error Tuple index is out of bounds
  const v = tup[k];
}

function mixedTupleOobNegStringLit(tup: [string, number]): void {
  // @skjs-expect-error Tuple index is out of bounds
  const v = tup["-1"];
}

function mixedTupleOobInfStringLit(tup: [string, number]): void {
  // @skjs-expect-error Tuple index is out of bounds
  const v = tup["Infinity"];
}

function mixedTupleOobNumberUnion(tup: [string, number], k: 0 | 5): void {
  // @skjs-expect-error Tuple index is out of bounds
  const v = tup[k];
}
