// Homomorphic modifier preservation for `K extends keyof T` and `keyof T`
// mapped object types (#634).
//
// In TypeScript, a mapped type `{ [P in C]: V }` is homomorphic when:
//   (a) `C` is syntactically `keyof Src` (for a type parameter or concrete type), or
//   (b) `C` is a type parameter `K` whose direct constraint is `keyof T`
//       (e.g., `type Pick<T, K extends keyof T> = { [P in K]: T[P] }`).
//
// Non-homomorphic mapped types (literal key unions `{ [P in "a" | "b"]: Src[P] }`,
// `{ [P in K]: ... }` where `K extends string` or `K extends keyof Concrete` or
// chained `K2 extends K1`) do NOT preserve source `readonly` / `?` modifiers.

declare const symA: unique symbol;
declare const symB: unique symbol;

type Src = {
  readonly roReq: number;
  readonly roOpt?: string;
  mutReq: boolean;
  mutOpt?: number;
  mutOptUndef?: string | undefined;
};

interface SrcIface {
  readonly id: number;
  tag?: string;
  count: number;
}

class SrcClass {
  readonly id: number = 1;
  label?: string;
  count: number = 0;
}

type NumKeySrc = {
  readonly 0: string;
  1?: number;
  2: boolean;
};

type SymSrc = {
  readonly [symA]: number;
  [symB]?: string;
};

type RoStrIdx = { readonly [k: string]: number };
type RoSymIdx = { readonly [k: symbol]: boolean };

// 1. Generic homomorphic aliases using `K extends keyof T` and `keyof T`

// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPick<T, K extends keyof T> = { [P in K]: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickRo<T, K extends keyof T> = { readonly [P in K]: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickPlusRo<T, K extends keyof T> = { +readonly [P in K]: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickMut<T, K extends keyof T> = { -readonly [P in K]: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickOpt<T, K extends keyof T> = { [P in K]?: T[P] };
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickPlusOpt<T, K extends keyof T> = { [P in K]+?: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickReq<T, K extends keyof T> = { [P in K]-?: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickMutReq<T, K extends keyof T> = { -readonly [P in K]-?: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickRoOpt<T, K extends keyof T> = { +readonly [P in K]+?: T[P] };

// Homomorphic with template that does NOT mention `T[P]` still preserves modifiers
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type HomConstVal<T, K extends keyof T> = { [P in K]: number };

// Default type parameter `K extends keyof T = keyof T`
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type PickOrAll<T, K extends keyof T = keyof T> = { [P in K]: T[P] };

// Wrapper alias forwarding `K extends keyof T`
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type MyPickWrap<T, K extends keyof T> = MyPick<T, K>;

// Direct `keyof T` homomorphic object mapped types
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type MyPartial<T> = { [P in keyof T]?: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type MyRequired<T> = { [P in keyof T]-?: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type MyReadonly<T> = { readonly [P in keyof T]: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type MyMutable<T> = { -readonly [P in keyof T]: T[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type MyIdentity<T> = { [P in keyof T]: T[P] };

// Direct `keyof Concrete` homomorphic mapped types
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type DirectKeyofConcrete = { [P in keyof Src]: Src[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type DirectKeyofConcreteReq = { [P in keyof Src]-?: Src[P] };

// Non-homomorphic mapped types (must NOT preserve source modifiers)
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type NonHomLiterals = { [P in "roReq" | "roOpt"]: Src[P] };
type NonHomStringK<K extends string> = { [P in K]: number };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
type NonHomKeyofConcrete<K extends keyof Src> = { [P in K]: Src[P] };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type NonHomChained<T, K1 extends keyof T, K2 extends K1> = { [P in K2]: T[P] };

// Value template using `T[P]` inside a union or nested structure
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type PickPlusBool<T, K extends keyof T> = { [P in K]: T[P] | boolean };
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error keyof on an abstract type is not yet supported by SKJS; use a known object or array shape with explicit type parameters
type PickInTuple<T, K extends keyof T> = { [P in K]: [T[P]] };

///////////////////////////////////////////////////////////////////////////////
// 2. Basic Pick<Src, ...> modifier preservation
///////////////////////////////////////////////////////////////////////////////

function pickPreservesReadonlyReq(p: MyPick<Src, "roReq">): void {
  p.roReq = 1;
}

function pickPreservesReadonlyOpt(p: MyPick<Src, "roOpt">): void {
  p.roOpt = "x";
}

function pickPreservesOptionalRead(p: MyPick<Src, "roOpt">): string {
  return p.roOpt;
}

function pickPreservesMutableAndOptional(): void {
  const ok: MyPick<Src, "roReq" | "roOpt" | "mutReq" | "mutOpt"> = {
    roReq: 1,
    mutReq: true,
  };
  ok.mutReq = false;
  ok.mutOpt = 42;
}

function pickMissingRequiredField(): MyPick<Src, "roReq" | "mutReq"> {
  return { roReq: 1 };
}

// Exact optionality (Rule 28): `mutOpt?: number` rejects explicit `undefined`,
// while `mutOptUndef?: string | undefined` allows explicit `undefined`.
function pickExactOptRejectsUndefined(): MyPick<Src, "mutOpt"> {
  return { mutOpt: undefined };
}

function pickExplicitUndefAllowsUndefined(): MyPick<Src, "mutOptUndef"> {
  return { mutOptUndef: undefined };
}

///////////////////////////////////////////////////////////////////////////////
// 3. Explicit modifier overrides (+readonly, -readonly, +?, -?)
///////////////////////////////////////////////////////////////////////////////

function pickAddReadonly(p: MyPickRo<Src, "mutReq">): void {
  p.mutReq = false;
}

function pickAddPlusReadonly(p: MyPickPlusRo<Src, "mutReq">): void {
  p.mutReq = false;
}

// -readonly makes fields mutable while preserving `?`
function pickRemoveReadonlyKeepsOptional(): void {
  const p: MyPickMut<Src, "roReq" | "roOpt"> = { roReq: 1 };
  p.roReq = 2;
  p.roOpt = "updated";
}

function pickRemoveReadonlyStillOptional(p: MyPickMut<Src, "roOpt">): string {
  return p.roOpt;
}

// ? / +? makes fields optional while preserving `readonly`
function pickAddOptionalKeepsReadonly(
  p: MyPickOpt<Src, "roReq" | "mutReq">,
): void {
  const empty: MyPickOpt<Src, "roReq" | "mutReq"> = {};
  const empty2: MyPickPlusOpt<Src, "mutReq"> = {};
  p.mutReq = false;
  p.roReq = 2;
}

// -? makes fields required (stripping synthetic optional undefined, preserving
// explicit `| undefined`) while preserving `readonly`
function pickRemoveOptionalKeepsReadonly(p: MyPickReq<Src, "roOpt">): void {
  const s: string = p.roOpt;
  p.roOpt = s;
}

function pickRemoveOptionalStripsExactUndef(
  p: MyPickReq<Src, "mutOpt">,
): number {
  return p.mutOpt;
}

function pickRemoveOptionalKeepsExplicitUndef(
  p: MyPickReq<Src, "mutOptUndef">,
): string {
  return p.mutOptUndef;
}

function pickRemoveOptionalAllowsExplicitUndef(): MyPickReq<
  Src,
  "mutOptUndef"
> {
  return { mutOptUndef: undefined };
}

// Combined overrides: -readonly -? and +readonly +?
function pickMutReq(p: MyPickMutReq<Src, "roOpt">): string {
  p.roOpt = "ok";
  return p.roOpt;
}

function pickRoOpt(p: MyPickRoOpt<Src, "mutReq">): void {
  const empty: MyPickRoOpt<Src, "mutReq"> = {};
  p.mutReq = false;
}

///////////////////////////////////////////////////////////////////////////////
// 4. Value templates: constant value, union with T[P], nested T[P]
///////////////////////////////////////////////////////////////////////////////

function homConstValPreservesReadonly(
  x: HomConstVal<Src, "roReq" | "mutOpt">,
): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const ok: HomConstVal<Src, "roReq" | "mutOpt"> = { roReq: 1 };
  x.roReq = 2;
}

function homConstValPreservesOptional(x: HomConstVal<Src, "mutOpt">): number {
  return x.mutOpt;
}

function pickPlusBoolExactOpt(): PickPlusBool<Src, "mutOpt"> {
  return { mutOpt: undefined };
}

// Inside a tuple `[T[P]]`, `T[P]` keeps `undefined` from optional source property
function pickInTupleKeepsUndef(): PickInTuple<Src, "mutOpt"> {
  return { mutOpt: [undefined] };
}

///////////////////////////////////////////////////////////////////////////////
// 5. Direct `keyof T` and `keyof Concrete` homomorphic object mapped types
///////////////////////////////////////////////////////////////////////////////

function partialPreservesReadonly(p: MyPartial<Src>): void {
  const empty: MyPartial<Src> = {};
  p.mutReq = true;
  p.roReq = 1;
}

function requiredPreservesReadonly(p: MyRequired<Src>): void {
  const s: string = p.roOpt;
  const n: number = p.mutOpt;
  p.roOpt = s;
}

function readonlyPreservesOptional(p: MyReadonly<Src>): void {
  const ok: MyReadonly<Src> = { roReq: 1, mutReq: true };
  p.mutReq = false;
}

function mutablePreservesOptional(p: MyMutable<Src>): string {
  p.roReq = 1;
  p.roOpt = "hi";
  return p.roOpt;
}

function identityPreservesBoth(p: MyIdentity<Src>): void {
  const ok: MyIdentity<Src> = { roReq: 1, mutReq: true };
  p.roReq = 1;
}

function directKeyofConcretePreserves(p: DirectKeyofConcrete): void {
  const ok: DirectKeyofConcrete = { roReq: 1, mutReq: true };
  p.roReq = 1;
}

function directKeyofConcreteReq(p: DirectKeyofConcreteReq): number {
  return p.mutOpt;
}

///////////////////////////////////////////////////////////////////////////////
// 6. Wrappers, defaults, `keyof Src`, and `never`
///////////////////////////////////////////////////////////////////////////////

function pickAllKeys(p: MyPick<Src, keyof Src>): void {
  const ok: MyPick<Src, keyof Src> = { roReq: 1, mutReq: true };
  p.roReq = 1;
}

function pickDefaultKeyof(p: PickOrAll<Src>): void {
  const ok: PickOrAll<Src> = { roReq: 1, mutReq: true };
  p.roReq = 1;
}

function pickWrapped(p: MyPickWrap<Src, "roReq" | "mutOpt">): void {
  const ok: MyPickWrap<Src, "roReq" | "mutOpt"> = { roReq: 1 };
  p.roReq = 1;
}

function pickNever(): MyPick<Src, never> {
  return {};
}

///////////////////////////////////////////////////////////////////////////////
// 7. Interfaces, classes, intersections, unions, numeric & symbol keys, indexes
///////////////////////////////////////////////////////////////////////////////

function pickInterface(p: MyPick<SrcIface, "id" | "tag" | "count">): void {
  const ok: MyPick<SrcIface, "id" | "tag" | "count"> = { id: 1, count: 0 };
  p.count = 2;
  p.id = 2;
}

function pickClass(p: MyPick<SrcClass, "id" | "label" | "count">): void {
  const ok: MyPick<SrcClass, "id" | "label" | "count"> = { id: 1, count: 0 };
  p.count = 2;
  p.id = 2;
}

type InterA = { readonly a: number; b?: string; c: boolean };
type InterB = { a: number; b: string; readonly c?: boolean };

// Intersection: readonly if either side is readonly; optional only if both are optional
function pickIntersection(p: MyPick<InterA & InterB, "a" | "b" | "c">): string {
  const b: string = p.b;
  p.a = 2;
  return b;
}

// Union: readonly if either branch is readonly; optional if either branch is optional
function pickUnionReadonly(p: MyPick<InterA | InterB, "a" | "b" | "c">): void {
  const ok: MyPick<InterA | InterB, "a" | "b" | "c"> = { a: 1 };
  p.a = 2;
}

function pickUnionOptional(
  p: MyPick<InterA | InterB, "a" | "b" | "c">,
): string {
  return p.b;
}

// Numeric keys
function pickNumericKeys(p: MyPick<NumKeySrc, 0 | 1>): void {
  const ok: MyPick<NumKeySrc, 0 | 1> = { 0: "hi" };
  p[0] = "bye";
}

// Unique symbol keys
function pickSymbolKeys(p: MyPick<SymSrc, typeof symA | typeof symB>): void {
  const ok: MyPick<SymSrc, typeof symA | typeof symB> = { [symA]: 1 };
  p[symA] = 2;
}

// Readonly index signatures
function pickRoStrIdx(p: MyPick<RoStrIdx, string>): void {
  const n: number | undefined = p["foo"];
  p["foo"] = 1;
}

function pickRoSymIdx(p: MyPick<RoSymIdx, symbol>, s: symbol): void {
  const b: boolean | undefined = p[s];
  p[s] = true;
}

///////////////////////////////////////////////////////////////////////////////
// 8. Non-homomorphic mapped types must NOT preserve modifiers
///////////////////////////////////////////////////////////////////////////////

// Literal key union `{ [P in "roReq" | "roOpt"]: Src[P] }` is NOT homomorphic
function nonHomLiteralsAreMutableAndRequired(): void {
  const x: NonHomLiterals = { roReq: 1, roOpt: undefined };
  x.roReq = 2;
  x.roOpt = "ok";
}

function nonHomLiteralsMissingOpt(): NonHomLiterals {
  return { roReq: 1 };
}

// `K extends string` is NOT homomorphic
function nonHomStringK(): void {
  const x: NonHomStringK<"a" | "b"> = { a: 1, b: 2 };
  x.a = 3;
}

// `K extends keyof Concrete` is NOT homomorphic in TypeScript
function nonHomKeyofConcreteMutable(): void {
  const x: NonHomKeyofConcrete<"roReq" | "roOpt"> = {
    roReq: 1,
    roOpt: undefined,
  };
  x.roReq = 2;
}

function nonHomKeyofConcreteMissingOpt(): NonHomKeyofConcrete<
  "roReq" | "roOpt"
> {
  return { roReq: 1 };
}

// Chained `K2 extends K1, K1 extends keyof T` is NOT homomorphic in TypeScript
function nonHomChainedMutable(): void {
  const x: NonHomChained<Src, "roReq" | "roOpt", "roReq" | "roOpt"> = {
    roReq: 1,
    roOpt: undefined,
  };
  x.roReq = 2;
}

function nonHomChainedMissingOpt(): NonHomChained<
  Src,
  "roReq" | "roOpt",
  "roReq" | "roOpt"
> {
  return { roReq: 1 };
}
