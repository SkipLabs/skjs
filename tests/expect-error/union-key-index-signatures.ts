// Union-key index signatures (#420 §3b/3c/4):
//   - Built-in `PropertyKey` (= `string | number | symbol`)
//   - Union index-signature keys in object types, interfaces, and classes
//   - Duplicate index signature rejection (TS2374) in object type literals,
//     interfaces, and classes
//   - Rejection of abstract type parameters (including constrained ones like
//     `K extends string | number`) as index-signature keys, while allowing
//     concrete alias instantiations (`Id<string | number>`, `PropertyKey`)
//   - Sound bracket reads and writes with union-typed keys (`string | number`,
//     `string | symbol`, `number | symbol`, `PropertyKey`, `"a" | 0`, etc.)

///////////////////////////////////////////////////////////////////////////////
// 1. Built-in `PropertyKey` type alias
///////////////////////////////////////////////////////////////////////////////

// @skjs-expect-error Cannot find type 'PropertyKey'
type PropKeyDict = { [k: PropertyKey]: number };

interface PropKeyInterface {
  // @skjs-expect-error Cannot find type 'PropertyKey'
  [k: PropertyKey]: string;
}

class PropKeyClass {
  // @skjs-expect-error Cannot find type 'PropertyKey'
  [k: PropertyKey]: boolean;
}

// @skjs-expect-error Cannot find type 'PropertyKey'
type ReadonlyPropKey = { readonly [k: PropertyKey]: number };

// @skjs-expect-error Cannot find type 'PropertyKey'
function acceptsPropertyKey(k: PropertyKey): string | number | symbol {
  return k;
}

///////////////////////////////////////////////////////////////////////////////
// 2. Union index signatures across object types, interfaces, and classes
///////////////////////////////////////////////////////////////////////////////

type SN = { [k: string | number]: number };
type SS = { [k: string | symbol]: number };
type NS = { [k: number | symbol]: number };
type SNS = { [k: string | number | symbol]: number };
type DupInSingleSig = { [k: string | string]: number };

interface SNInterface {
  [k: string | number]: number;
}
interface SSInterface {
  readonly [k: string | symbol]: string;
}
class NSClass {
  [k: number | symbol]: boolean;
}
class ReadonlySNSClass {
  readonly [k: string | number | symbol]: number;
}

// Concrete generic alias instantiation resolving to a union key type
type Id<T> = T;
type ConcreteUnionKey = { [k: Id<string | number>]: number };
type ConcreteAllKeys = { [k: Id<string | number | symbol>]: string };

function useConcreteUnionKey(x: ConcreteUnionKey): number | undefined {
  return x["a"] ?? x[0];
}

// Invalid union members are still rejected (TS1268)
// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type BadUnionBool = { [k: string | boolean]: number };

// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type BadUnionLit = { [k: string | 0]: number };

interface BadUnionIface {
  // @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
  [k: number | null]: number;
}

class BadUnionClass {
  // @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
  [k: symbol | undefined]: number;
}

///////////////////////////////////////////////////////////////////////////////
// 3. Duplicate index signatures (TS2374) — object type literals, interfaces,
//    and classes
///////////////////////////////////////////////////////////////////////////////

// Object type literals: currently NOT checked (silently merged) — pinned here
// before adding TS2374 enforcement to createTFields.
type DupObjOverlapNum = { [k: string | number]: number; [j: number]: number };
type DupObjOverlapCross = {
  [k: string | number]: number;
  [j: number | symbol]: string;
};
type DupObjSameKind = { [k: string]: number; [j: string]: string };
type DupObjReadonlyVsMutable = {
  readonly [k: string]: number;
  [j: string]: number;
};
type DupObjAllAndSym = {
  [k: string | number | symbol]: number;
  [j: symbol]: number;
};

// Non-overlapping index signatures in object type literals remain valid
type OkObjStrAndNum = { [k: string]: number; [j: number]: number };
type OkObjSNAndSym = { [k: string | number]: number; [j: symbol]: string };
type OkObjNumAndSym = { [k: number]: number; [j: symbol]: string };

// Interfaces and classes already enforce TS2374
interface DupIfaceOverlap {
  [k: string | number]: number;
  // @skjs-expect-error Duplicate index signature for type 'number'.
  [j: number | symbol]: string;
}

interface DupIfaceReadonly {
  readonly [k: string | symbol]: number;
  // @skjs-expect-error Duplicate index signature for type 'symbol'.
  [j: symbol]: number;
}

class DupClassOverlap {
  [k: string | number]: number;
  // @skjs-expect-error Duplicate index signature for type 'string'.
  [j: string]: number;
}

// Inherited override via `extends` is NOT a duplicate
interface BaseSN {
  [k: string | number]: number | string;
}
interface SubSN extends BaseSN {
  [k: number]: number;
}

// Intersection of two indexed types is NOT a duplicate
type InterSN = { [k: string | number]: number } & { [j: number]: number };

///////////////////////////////////////////////////////////////////////////////
// 4. Abstract type parameters in index signature keys (soundness fix)
///////////////////////////////////////////////////////////////////////////////

// Unconstrained K is already rejected
// @skjs-expect-error An index signature parameter type must be 'string', 'number', or 'symbol'
type BadGenericUnconstrained<K> = { [k: K]: number };

// Constrained K extends string | number: currently resolves via upper bound
// (UNSOUND — allows fabricating a string index from a number-only object!).
// Pinned here before rejecting abstract type parameters in resolveIndexKeyKinds.
type BadGenericConstrained<K extends string | number> = { [k: K]: number };
type BadGenericString<K extends string> = { [k: K]: number };
interface BadGenericIface<K extends string | number> {
  [k: K]: number;
}
class BadGenericClass<K extends string | number> {
  [k: K]: number;
}

function unsoundFromConstrainedGeneric<K extends string | number>(
  x: BadGenericConstrained<K>,
): { [k: string]: number } {
  // Currently silently accepted because K expanded to its upper bound `string | number`!
  return x;
}

///////////////////////////////////////////////////////////////////////////////
// 5. Bracket reads & writes with union-typed keys
///////////////////////////////////////////////////////////////////////////////

function readSN(x: SN, k: string | number): number | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

function readSS(x: SS, k: string | symbol): number | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

function readNS(x: NS, k: number | symbol): number | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

function readSNS(x: SNS, k: string | number | symbol): number | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

// A string-only index covers `string | number` (JS coerces number keys to string)
function readStringOnlyWithSN(
  x: { [k: string]: number },
  k: string | number,
): number | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

// A number-only index does NOT cover `string | number`
function readNumberOnlyWithSN(
  x: { [k: number]: number },
  k: string | number,
): number | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

// `string | number` index does NOT cover `string | number | symbol`
function readSNWithSNS(x: SN, k: string | number | symbol): number | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

// Invalid union key member (`boolean`) must be rejected (TS2538)
function readWithInvalidUnionKey(x: SNS, k: string | boolean): unknown {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

// Writes with union keys
function writeSN(x: SN, k: string | number): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = 42;
}

function writeSNS(x: SNS, k: string | number | symbol): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = 42;
}

function writeWrongValueSN(x: SN, k: string | number): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = "not a number";
}

function writeReadonlySN(
  x: { readonly [k: string | number]: number },
  k: string | number,
): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = 42;
}

// Dual index with different value types: read yields union, write requires intersection
function readDualDiffTypes(
  x: { [k: string]: number | string; [k: number]: number },
  k: string | number,
): number | string | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

function writeDualDiffTypesOk(
  x: { [k: string]: number | string; [k: number]: number },
  k: string | number,
): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = 42;
}

function writeDualDiffTypesBad(
  x: { [k: string]: number | string; [k: number]: number },
  k: string | number,
): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = "oops";
}

// Named field consistency with union key:
// - Read unions in reachable declared fields
// - Write intersects reachable declared fields (and readonly blocks writes)
function readMixedNamedSN(
  x: { a: number; 0: string; [k: string | number]: boolean },
  k: string | number,
): number | string | boolean | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

function writeMixedReadonlyNamedSN(
  x: { readonly a: number; [k: string | number]: number },
  k: string | number,
): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = 1;
}

// Mixed literal union key across kinds (`"a" | 0`)
function readLiteralCrossKind(
  x: { a: string; 0: number },
  k: "a" | 0,
): string | number {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

function writeLiteralCrossKindBad(
  x: { a: string; 0: number },
  k: "a" | 0,
): void {
  // @skjs-expect-error This type cannot be used as an index
  x[k] = "only string";
}

// Narrowed receiver with union key (from union of indexed types)
function readUnionReceiverSN(
  x: SN | { [k: string | number]: string },
  k: string | number,
): number | string | undefined {
  // @skjs-expect-error This type cannot be used as an index
  return x[k];
}

// Subtyping & assignability with union-key index signatures
function snsToSN(x: SNS): SN {
  return x;
}

function snToSNS(x: SN): SNS {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function snToReadonlySN(x: SN): { readonly [k: string | number]: number } {
  return x;
}

function roSNToMutableSN(x: { readonly [k: string | number]: number }): SN {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}
