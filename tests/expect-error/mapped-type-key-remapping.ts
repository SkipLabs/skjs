///////////////////////////////////////////////////////////////////////////////
// Tests for mapped-type `as` key remapping:
//   { [readonly|+readonly|-readonly] [P in Constraint as NameType][?|+?|-?]: ValueType }
///////////////////////////////////////////////////////////////////////////////

// 1. Key filtering via `as never`
type DropAll = { [K in "a" | "b" as never]: number };

function dropAllAccept(): DropAll {
  return {};
}

// 2. Concrete key renaming via template literal types (value type sees original P)
type Prefixed = { [K in "a" | "b" as `pre_${K}`]: K };

function prefixedAccept(): Prefixed {
  return { pre_a: "a", pre_b: "b" };
}

function prefixedWrongValue(): Prefixed {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { pre_a: "b", pre_b: "b" };
}

function prefixedMissingKey(): Prefixed {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { pre_a: "a" };
}

// 3. Conditional key filtering (`as K extends ... ? ... : ...`)
type OmitA = { [K in "a" | "b" | "c" as K extends "a" ? never : K]: K };

function omitAAccept(): OmitA {
  return { b: "b", c: "c" };
}

function omitAReadDropped(x: OmitA): unknown {
  // @skjs-expect-error Property 'a' does not exist on this type
  return x.a;
}

// 4. Conditional key renaming (including nested conditionals)
type RenameMulti = {
  [K in "a" | "b" | "c" as K extends "a"
    ? "alpha"
    : K extends "b"
      ? never
      : K]: K;
};

function renameMultiAccept(): RenameMulti {
  return { alpha: "a", c: "c" };
}

function renameMultiWrongValue(): RenameMulti {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { alpha: "b", c: "c" };
}

// 5. Filtering via intersection (`as K & U`) — works without conditionals
type KeepAB = { [K in "a" | "b" | "c" as K & ("a" | "b")]: K };

function keepABAccept(): KeepAB {
  return { a: "a", b: "b" };
}

function keepABReadDropped(x: KeepAB): unknown {
  // @skjs-expect-error Property 'c' does not exist on this type
  return x.c;
}

// 6. Remapping a single key to a union of keys (key fan-out)
type FanOut = { [K in "a" as "x" | "y"]: K };

function fanOutAccept(): FanOut {
  return { x: "a", y: "a" };
}

function fanOutMissingY(): FanOut {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { x: "a" };
}

// 7. Key collision: multiple source keys remapping to the same output key
//    produces the union of their value types.
type Collide = { [K in "a" | "b" as "x"]: K };

function collideAcceptA(): Collide {
  return { x: "a" };
}

function collideAcceptB(): Collide {
  return { x: "b" };
}

function collideReadExact(c: Collide): "a" | "b" {
  return c.x;
}

function collideReadTooNarrow(c: Collide): "a" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return c.x;
}

function collideWriteBoth(c: Collide): void {
  const a: "a" = "a";
  const b: "b" = "b";
  c.x = a;
  c.x = b;
}

// 8. Numeric literal keys & symbol literal keys in `Constraint` and `NameType`
type NumToStr = { [K in 0 | 1 as `n_${K}`]: K };

function numToStrAccept(): NumToStr {
  return { n_0: 0, n_1: 1 };
}

function numToStrWrongVal(): NumToStr {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { n_0: "0", n_1: 1 };
}

declare const symA: unique symbol;
declare const symB: unique symbol;

type SymSrc = { [symA]: number; readonly [symB]?: string };

type SymFilter = {
  [K in keyof SymSrc as K extends typeof symA ? K : never]: K;
};

function symFilterAccept(): SymFilter {
  return { [symA]: symA };
}

function symFilterDropped(x: SymFilter): unknown {
  // @skjs-expect-error This symbol property does not exist on the object
  return x[symB];
}

type SymRename = { [K in "a" as typeof symA]: K };

function symRenameAccept(): SymRename {
  return { [symA]: "a" };
}

// 9. Explicit modifiers (`readonly`, `+readonly`, `-readonly`, `?`, `+?`, `-?`)
type ExplicitRo = { readonly [K in "a" | "b" as `r_${K}`]: number };

function explicitRoRejectWrite(x: ExplicitRo): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.r_a = 1;
}

type ExplicitPlusRo = { +readonly [K in "a" as "b"]: number };

function explicitPlusRoRejectWrite(x: ExplicitPlusRo): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.b = 1;
}

type ExplicitOpt = { [K in "a" as "b"]?: number };

function explicitOptAcceptEmpty(): ExplicitOpt {
  return {};
}

function explicitOptReadNeedsUndefined(x: ExplicitOpt): number {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.b;
}

// 10. Homomorphic modifier preservation (`[K in keyof T as ...]`)
interface HomSrc {
  readonly a: number;
  b?: string;
  readonly c?: boolean;
  d: number;
}

type HomRemap = { [K in keyof HomSrc as `k_${K}`]: K };

function homRemapReadonlyPreserved(x: HomRemap): void {
  const a: "a" = "a";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.k_a = a;
}

function homRemapOptionalPreserved(x: HomRemap): "b" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.k_b;
}

function homRemapBothReadonly(x: HomRemap): void {
  const c: "c" = "c";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.k_c = c;
}

function homRemapBothOptional(x: HomRemap): "c" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.k_c;
}

function homRemapMutableRequired(x: HomRemap): "d" {
  const d: "d" = "d";
  x.k_d = d;
  return x.k_d;
}

// Homomorphic modifier removal (`-readonly`, `-?`)
type HomStrip = { -readonly [K in keyof HomSrc as `s_${K}`]-?: K };

function homStripAccept(x: HomStrip): "b" {
  const a: "a" = "a";
  const c: "c" = "c";
  x.s_a = a;
  x.s_c = c;
  return x.s_b;
}

// Homomorphic modifier addition (`readonly`, `?`)
type HomAdd = { readonly [K in keyof HomSrc as `a_${K}`]?: K };

function homAddRejectWrite(x: HomAdd): void {
  const d: "d" = "d";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.a_d = d;
}

function homAddRejectNonOptionalRead(x: HomAdd): "d" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.a_d;
}

// Homomorphic preservation on symbol keys
type SymHom = { [K in keyof SymSrc as K]: boolean };

function symHomReadonlyPreserved(x: SymHom): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[symB] = true;
}

function symHomOptionalPreserved(x: SymHom): boolean {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x[symB];
}

function symHomMutableRequired(x: SymHom): boolean {
  x[symA] = false;
  return x[symA];
}

// 11. Homomorphic key collision merges modifiers soundly (order-independent):
//     readonly if ANY contributing key is readonly; optional if ANY is optional.
type CollideModSrc = { readonly a: number; b: string };
type CollideModRo = { [K in keyof CollideModSrc as "x"]: K };

function collideModRoRejectWrite(x: CollideModRo): void {
  const a: "a" = "a";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.x = a;
}

type CollideOptSrc = { a?: number; b: string };
type CollideModOpt = { [K in keyof CollideOptSrc as "x"]: K };

function collideModOptRead(x: CollideModOpt): "a" | "b" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.x;
}

// 12. Generic alias using `as` key remapping (Omit-by-key / PrefixKeys)
type PrefixKeys<T> = { [K in keyof T as `p_${K & string}`]: K };

function prefixKeysUse(x: PrefixKeys<HomSrc>): void {
  const _d: "d" = x.p_d;
}

function prefixKeysReadonly(x: PrefixKeys<HomSrc>): void {
  const a: "a" = "a";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.p_a = a;
}

type OmitKeys<T, Drop> = {
  [K in keyof T as K extends Drop ? never : K]: K;
};

function omitKeysUse(x: OmitKeys<HomSrc, "c" | "d">): "a" {
  return x.a;
}

function omitKeysDropped(x: OmitKeys<HomSrc, "c" | "d">): unknown {
  // @skjs-expect-error Property 'c' does not exist on this type
  return x.c;
}

// 13. Remapping to an index signature (`as string` / `as number` / `as symbol`)
type LitToStrIdx = { [K in "a" | "b" as string]: K };

function litToStrIdxAccept(x: LitToStrIdx): "a" | "b" | undefined {
  return x["any"];
}

function litToStrIdxWrite(x: LitToStrIdx): void {
  const a: "a" = "a";
  const b: "b" = "b";
  x["any"] = a;
  x["other"] = b;
}

type LitToRoStrIdx = { readonly [K in "a" | "b" as string]: K };

function litToRoStrIdxRejectWrite(x: LitToRoStrIdx): void {
  const a: "a" = "a";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x["any"] = a;
}

// 14. Remapping from an index signature (`K in string as ...`)
type StrIdxToConst = { [K in string as "x"]: K };

function strIdxToConstRead(x: StrIdxToConst): string {
  return x.x;
}

function strIdxToConstTooNarrow(x: StrIdxToConst): "x" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.x;
}

type StrIdxDrop = { [K in string as never]: number };

function strIdxDropAccept(): StrIdxDrop {
  return {};
}

// 15. Invalid / unsupported `as` key shapes — must error cleanly!
// Non-key type in `as`
// @skjs-expect-error Type 'boolean' is not assignable to type 'string | number | symbol'
type BadAsBool = { [K in "a" as boolean]: number };

// @skjs-expect-error Type '{ x: number; }' is not assignable to type 'string | number | symbol'
type BadAsObj = { [K in "a" as { x: number }]: number };

// Abstract key type in `as` (type parameter not instantiated to concrete key)
function abstractAsKey<NewK extends string>(): {
  // @skjs-expect-error Mapped type 'as' clause produces an abstract key type, which is not yet supported by SKJS
  [K in "a" as NewK]: number;
} {
  return {};
}

// Abstract conditional in `as` (cannot be decided statically)
function abstractCondAs<Drop extends string>(): {
  // @skjs-expect-error Conditional types with abstract operands in a mapped type 'as' clause are not yet supported by SKJS
  [K in "a" | "b" as K extends Drop ? never : K]: number;
} {
  return {};
}

// 16. Circular type alias detection through `as` clause and mapped key constraint
// @skjs-expect-error Type alias 'CircInAs' circularly references itself
type CircInAs = { [K in "a" as CircInAs]: number };

// @skjs-expect-error Type alias 'CircInConstraint' circularly references itself
type CircInConstraint = { [K in CircInConstraint as "a"]: number };

// Recursive value type is deferred (valid, NOT circular!)
type DeferredValue = { [K in "a" as "next"]?: DeferredValue };

function deferredValueAccept(): DeferredValue {
  return { next: {} };
}

// 17. Homomorphic mapped type with `as` over a tuple produces an object type
//     (matching tsc, NOT a tuple), and `T[K]` works in `ValueType` and `as`.
type TupleRemap = { [K in keyof [number, string] as `k_${K & string}`]: K };

function tupleRemapNotATuple(x: TupleRemap): [number, string] {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function tupleRemapHasObjKey(x: TupleRemap): "0" {
  return x.k_0;
}

type OmitByVal<T> = {
  [K in keyof T as T[K] extends string | undefined ? never : K]: T[K];
};

function omitByValAccept(x: OmitByVal<HomSrc>): number {
  return x.d;
}

function omitByValDropped(x: OmitByVal<HomSrc>): unknown {
  // @skjs-expect-error Property 'b' does not exist on this type
  return x.b;
}

function omitByValReadonlyPreserved(x: OmitByVal<HomSrc>): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.a = 42;
}

// Homomorphic collision in reverse property order (first property mutable,
// second readonly; first required, second optional) proves order-independence
// (sounder than tsc's first-key-wins modifier merge).
type CollideModSrcRev = { b: string; readonly a: number };
type CollideModRoRev = { [K in keyof CollideModSrcRev as "x"]: K };

function collideModRoRevRejectWrite(x: CollideModRoRev): void {
  const a: "a" = "a";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.x = a;
}

type CollideOptSrcRev = { b: string; a?: number };
type CollideModOptRev = { [K in keyof CollideOptSrcRev as "x"]: K };

function collideModOptRevRead(x: CollideModOptRev): "a" | "b" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.x;
}

// 18. `infer` inside a mapped-type `as` conditional is rejected cleanly
type BadInferAs = {
  // @skjs-expect-error The 'infer' keyword is not yet supported by SKJS
  [K in "a" as K extends infer U ? U : never]: number;
};

// 19. Nested abstract type parameters in mapped-type `as` conditionals
//     are detected as abstract and rejected with SKJS9020 outside alias
//     validation rather than silently evaluating to the false branch (SkipLabs/skjs#76).
function nestedAbstractObjAs<T>(x: {
  // @skjs-expect-error Conditional types with abstract operands in a mapped type 'as' clause are not yet supported by SKJS
  [K in "a" as { readonly v: T } extends { readonly v: string }
    ? K
    : never]: number;
}): void {
  void x;
}

function nestedAbstractArrAs<T>(x: {
  // @skjs-expect-error Conditional types with abstract operands in a mapped type 'as' clause are not yet supported by SKJS
  [K in "a" as T[] extends string[] ? never : K]: number;
}): void {
  void x;
}

function nestedAbstractFnAs<T>(x: {
  // @skjs-expect-error Conditional types with abstract operands in a mapped type 'as' clause are not yet supported by SKJS
  [K in "a" as ((v: T) => void) extends (v: string) => void
    ? K
    : never]: number;
}): void {
  void x;
}

// Generic function type `<U>(x: U) => U` has only a *bound* type parameter `U`
// (not a free outer abstract `TParam`), so it MUST remain concrete.
type KeepIfGenericId<F> = {
  [K in "a" as F extends <U>(x: U) => U ? K : never]: number;
};
function boundTParamIsConcrete(x: KeepIfGenericId<<V>(x: V) => V>): number {
  return x.a;
}

// Generic type alias with nested abstract `T` defers during alias validation
// and evaluates concretely at instantiation sites.
type AliasNestedAbstract<T> = {
  [K in "a" as { readonly v: T } extends { readonly v: string }
    ? K
    : never]: number;
};
function aliasNestedAbstractInst(
  ok: AliasNestedAbstract<string>,
  empty: AliasNestedAbstract<number>,
): number {
  __SKJS_show_expanded(empty, "{}");
  return ok.a;
}

// 20. Naked type parameter distribution in mapped-type `as` conditionals
//     distributes over all concrete union members (including non-PropertyKey
//     unions and `boolean` = `true | false`), while non-naked `[U]` stays
//     non-distributive (SkipLabs/skjs#76).
type KeepIfStr<U> = { [K in "a" as U extends string ? K : never]: number };
type KeepIfTrue<U> = { [K in "a" as U extends true ? K : never]: number };
type MapBool<U> = { [K in "x" as U extends true ? "yes" : "no"]: number };
type KeepIfHasA<U> = {
  [K in "a" as U extends { readonly a: number } ? K : never]: number;
};
// Tuple-wrapped `[U] extends [string]` is non-naked and must NOT distribute.
type NonDistKeepIfStr<U> = {
  [K in "a" as [U] extends [string] ? K : never]: number;
};

function testNonPropertyKeyDist(
  sNull: KeepIfStr<"x" | null>,
  bTrue: KeepIfTrue<boolean>,
  bMap: MapBool<boolean>,
  objU: KeepIfHasA<{ readonly a: number } | { readonly b: string }>,
  nonDist: NonDistKeepIfStr<"x" | null>,
): void {
  __SKJS_show_expanded(sNull, "{ a: number; }");
  __SKJS_show_expanded(bTrue, "{ a: number; }");
  __SKJS_show_expanded(bMap, "{ no: number; yes: number; }");
  __SKJS_show_expanded(objU, "{ a: number; }");
  __SKJS_show_expanded(nonDist, "{}");
}
