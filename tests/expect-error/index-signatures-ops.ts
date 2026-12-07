///////////////////////////////////////////////////////////////////////////////
// Test 1: Union of indexed types
///////////////////////////////////////////////////////////////////////////////

interface StrIdx {
  [key: string]: number;
}
interface StrIdxStr {
  [key: string]: string;
}

type StrIdxUnion = StrIdx | StrIdxStr;

function testUnionAccess(x: StrIdxUnion): number | string | undefined {
  return x["key"];
}

///////////////////////////////////////////////////////////////////////////////
// Test 2: Intersection of indexed types
///////////////////////////////////////////////////////////////////////////////

type StrIdxInter = StrIdx & StrIdxStr;

// Mutable disjoint index signatures have get = never, set = number | string,
// which is provably uninhabited (never) so property access is rejected.
function testInterAccess(x: StrIdxInter): undefined {
  // @skjs-expect-error Cannot access a property on type 'StrIdxInter'
  return x["key"];
}

type ReadonlyStrIdxInter = { readonly [key: string]: number } & {
  readonly [key: string]: string;
};

// Readonly disjoint index signatures remain inhabited (by {}) with get = never:
// the intersected index proves no string key can hold any value, so it
// contributes no members and the access is rejected with the never-index note.
function testReadonlyInterAccess(x: ReadonlyStrIdxInter): undefined {
  // @skjs-expect-error Property 'key' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return x["key"];
}

type NumIdxA = { [key: number]: number };
type NumIdxB = { [key: number]: string };
type NumIdxInter = NumIdxA & NumIdxB;

// Mutable disjoint number indexes collapse to never.
function testNumInterAccess(x: NumIdxInter): undefined {
  // @skjs-expect-error Cannot access a property on type 'NumIdxInter'
  return x[0];
}

type ReadonlyNumIdxInter = { readonly [key: number]: number } & {
  readonly [key: number]: string;
};

// Readonly disjoint number indexes remain inhabited with get = never.
function testReadonlyNumInterAccess(x: ReadonlyNumIdxInter): undefined {
  // @skjs-expect-error Property '0' does not exist on this type
  // @skjs-expect-error-line2 This key is provably absent: its covering index signature is never
  return x[0];
}

///////////////////////////////////////////////////////////////////////////////
// Test 3: Union of indexed + non-indexed
///////////////////////////////////////////////////////////////////////////////

interface HasName {
  name: string;
}

type MixedUnion = StrIdx | HasName;

// On StrIdx: x.name gives number | undefined; on HasName: string
// Union should give string | number | undefined
function testMixedUnionField(x: MixedUnion): string | number | undefined {
  return x.name;
}

///////////////////////////////////////////////////////////////////////////////
// Test 4: Intersection of indexed + normal fields
///////////////////////////////////////////////////////////////////////////////

// StrIdx & HasName is uninhabited: `name` would need to hold both string and
// number while StrIdx allows writing numbers to every string key.
type MixedInter = StrIdx & HasName;

function testMixedInterIndex(x: MixedInter): number | undefined {
  // @skjs-expect-error Cannot access a property on type 'MixedInter'
  return x["key"];
}

function testMixedInterField(x: MixedInter): string {
  // @skjs-expect-error Cannot access a property on type 'MixedInter'
  return x.name;
}

// Compatible readonly index + named field stays inhabited.
type MixedCompatibleInter = {
  readonly [key: string]: string | number;
} & HasName;

function testMixedCompatibleInterIndex(
  x: MixedCompatibleInter,
): string | number | undefined {
  return x["key"];
}

function testMixedCompatibleInterField(x: MixedCompatibleInter): string {
  return x.name;
}

///////////////////////////////////////////////////////////////////////////////
// Test 5: Assignability with unions containing indexed types
///////////////////////////////////////////////////////////////////////////////

function assignStrIdxToUnion(s: StrIdx): StrIdxUnion {
  return s;
}

function assignStrIdxStrToUnion(s: StrIdxStr): StrIdxUnion {
  return s;
}

///////////////////////////////////////////////////////////////////////////////
// Test 6: Dual-index types (string + number)
///////////////////////////////////////////////////////////////////////////////

interface DualIdx {
  [key: string]: number | string;
  [key: number]: number;
}

// Readonly: no setter check, getter passes (number <: number | string)
interface DualIdxReadonly {
  readonly [key: string]: number | string;
  readonly [key: number]: number;
}

function testDualIdxReadonlyString(
  x: DualIdxReadonly,
): number | string | undefined {
  return x["key"];
}

function testDualIdxReadonlyNumber(x: DualIdxReadonly): number | undefined {
  return x[0];
}

function testDualIdxString(x: DualIdx): number | string | undefined {
  return x["key"];
}

function testDualIdxNumber(x: DualIdx): number | undefined {
  return x[0];
}

///////////////////////////////////////////////////////////////////////////////
// Test 7: Cross-kind union
///////////////////////////////////////////////////////////////////////////////

interface NumIdx {
  [key: number]: number;
}

type StrNumUnion = StrIdx | NumIdx;

// TS: Property '0' does not exist on type 'StrNumUnion'
// Union means access must work on BOTH sides; NumIdx has no string index
function testCrossKindUnionNum(x: StrNumUnion): number | undefined {
  return x[0];
}

///////////////////////////////////////////////////////////////////////////////
// Test 8: Cross-kind intersection
///////////////////////////////////////////////////////////////////////////////

type StrNumInter = StrIdx & NumIdx;

// Intersection: string index has number, number index also has number
function testCrossKindInterStr(x: StrNumInter): number | undefined {
  return x["key"];
}

function testCrossKindInterNum(x: StrNumInter): number | undefined {
  return x[0];
}

///////////////////////////////////////////////////////////////////////////////
// Test 9: String-indexed assignable to number-indexed (string covers number)
///////////////////////////////////////////////////////////////////////////////

function strIdxToNumIdx(s: StrIdx): NumIdx {
  return s;
}

// Number-indexed NOT assignable to string-indexed
function numIdxToStrIdx(n: NumIdx): StrIdx {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return n;
}

///////////////////////////////////////////////////////////////////////////////
// Test 10: Dual-index assignability
///////////////////////////////////////////////////////////////////////////////

function dualToStrIdx(d: DualIdx): StrIdxUnion {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return d;
}

function dualToNumIdx(d: DualIdx): NumIdx {
  return d;
}

///////////////////////////////////////////////////////////////////////////////
// Test 11: Cross-kind subtyping — number index must be compatible with
// super's string index (number keys are a subset of string keys)
///////////////////////////////////////////////////////////////////////////////

interface StrIdxBool {
  [key: string]: boolean;
}

interface NumIdxBool {
  [key: number]: boolean;
}

interface DualIdxBadCross {
  [key: string]: boolean;
  [key: number]: number;
}

// DualIdxBadCross's number index (number) is not compatible with
// StrIdxBool's string index (boolean)
function dualBadCrossToStrBool(d: DualIdxBadCross): StrIdxBool {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return d;
}

// Good: number index compatible with string index
interface DualIdxGoodCross {
  [key: string]: number | boolean;
  [key: number]: number;
}

// Readonly: no setter check, getter passes (number <: number | boolean)
interface DualIdxGoodCrossReadonly {
  readonly [key: string]: number | boolean;
  readonly [key: number]: number;
}

function dualGoodCrossReadonlyToStrWide(d: DualIdxGoodCrossReadonly): {
  readonly [key: string]: number | boolean;
} {
  return d;
}

function dualGoodCrossToStrWide(d: DualIdxGoodCross): {
  [key: string]: number | boolean;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return d;
}
