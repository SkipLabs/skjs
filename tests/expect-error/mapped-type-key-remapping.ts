///////////////////////////////////////////////////////////////////////////////
// Tests for mapped-type `as` key remapping:
//   { [readonly|+readonly|-readonly] [P in Constraint as NameType][?|+?|-?]: ValueType }
///////////////////////////////////////////////////////////////////////////////

// 1. Key filtering via `as never`
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type DropAll = { [K in "a" | "b" as never]: number };

function dropAllAccept(): DropAll {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

// 2. Concrete key renaming via template literal types (value type sees original P)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type Prefixed = { [K in "a" | "b" as `pre_${K}`]: K };

function prefixedAccept(): Prefixed {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type OmitA = { [K in "a" | "b" | "c" as K extends "a" ? never : K]: K };

function omitAAccept(): OmitA {
  return { b: "b", c: "c" };
}

function omitAReadDropped(x: OmitA): unknown {
  return x.a;
}

// 4. Conditional key renaming (including nested conditionals)
type RenameMulti = {
  // @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
  [K in "a" | "b" | "c" as K extends "a"
    ? "alpha"
    : K extends "b"
      ? never
      : K]: K;
};

function renameMultiAccept(): RenameMulti {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { alpha: "a", c: "c" };
}

function renameMultiWrongValue(): RenameMulti {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { alpha: "b", c: "c" };
}

// 5. Filtering via intersection (`as K & U`) — works without conditionals
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type KeepAB = { [K in "a" | "b" | "c" as K & ("a" | "b")]: K };

function keepABAccept(): KeepAB {
  return { a: "a", b: "b" };
}

function keepABReadDropped(x: KeepAB): unknown {
  return x.c;
}

// 6. Remapping a single key to a union of keys (key fan-out)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type FanOut = { [K in "a" as "x" | "y"]: K };

function fanOutAccept(): FanOut {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { x: "a", y: "a" };
}

function fanOutMissingY(): FanOut {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { x: "a" };
}

// 7. Key collision: multiple source keys remapping to the same output key
//    produces the union of their value types.
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type Collide = { [K in "a" | "b" as "x"]: K };

function collideAcceptA(): Collide {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { x: "a" };
}

function collideAcceptB(): Collide {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { x: "b" };
}

function collideReadExact(c: Collide): "a" | "b" {
  // @skjs-expect-error Property 'x' does not exist on this type
  return c.x;
}

function collideReadTooNarrow(c: Collide): "a" {
  // @skjs-expect-error Property 'x' does not exist on this type
  return c.x;
}

function collideWriteBoth(c: Collide): void {
  // @skjs-expect-error Property 'x' does not exist on this type
  c.x = "a";
  c.x = "b";
}

// 8. Numeric literal keys & symbol literal keys in `Constraint` and `NameType`
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type NumToStr = { [K in 0 | 1 as `n_${K}`]: K };

function numToStrAccept(): NumToStr {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
  // @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
  // @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
  [K in keyof SymSrc as K extends typeof symA ? K : never]: K;
};

function symFilterAccept(): SymFilter {
  return { [symA]: symA };
}

function symFilterDropped(x: SymFilter): unknown {
  return x[symB];
}

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type SymRename = { [K in "a" as typeof symA]: K };

function symRenameAccept(): SymRename {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { [symA]: "a" };
}

// 9. Explicit modifiers (`readonly`, `+readonly`, `-readonly`, `?`, `+?`, `-?`)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type ExplicitRo = { readonly [K in "a" | "b" as `r_${K}`]: number };

function explicitRoRejectWrite(x: ExplicitRo): void {
  // @skjs-expect-error Property 'r_a' does not exist on this type
  x.r_a = 1;
}

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type ExplicitPlusRo = { +readonly [K in "a" as "b"]: number };

function explicitPlusRoRejectWrite(x: ExplicitPlusRo): void {
  // @skjs-expect-error Property 'b' does not exist on this type
  x.b = 1;
}

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type ExplicitOpt = { [K in "a" as "b"]?: number };

function explicitOptAcceptEmpty(): ExplicitOpt {
  return {};
}

function explicitOptReadNeedsUndefined(x: ExplicitOpt): number {
  // @skjs-expect-error Property 'b' does not exist on this type
  return x.b;
}

// 10. Homomorphic modifier preservation (`[K in keyof T as ...]`)
interface HomSrc {
  readonly a: number;
  b?: string;
  readonly c?: boolean;
  d: number;
}

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type HomRemap = { [K in keyof HomSrc as `k_${K}`]: K };

function homRemapReadonlyPreserved(x: HomRemap): void {
  // @skjs-expect-error Property 'k_a' does not exist on this type
  x.k_a = "a";
}

function homRemapOptionalPreserved(x: HomRemap): "b" {
  // @skjs-expect-error Property 'k_b' does not exist on this type
  return x.k_b;
}

function homRemapBothReadonly(x: HomRemap): void {
  // @skjs-expect-error Property 'k_c' does not exist on this type
  x.k_c = "c";
}

function homRemapBothOptional(x: HomRemap): "c" {
  // @skjs-expect-error Property 'k_c' does not exist on this type
  return x.k_c;
}

function homRemapMutableRequired(x: HomRemap): "d" {
  // @skjs-expect-error Property 'k_d' does not exist on this type
  x.k_d = "d";
  return x.k_d;
}

// Homomorphic modifier removal (`-readonly`, `-?`)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type HomStrip = { -readonly [K in keyof HomSrc as `s_${K}`]-?: K };

function homStripAccept(x: HomStrip): "b" {
  // @skjs-expect-error Property 's_a' does not exist on this type
  x.s_a = "a";
  x.s_c = "c";
  return x.s_b;
}

// Homomorphic modifier addition (`readonly`, `?`)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type HomAdd = { readonly [K in keyof HomSrc as `a_${K}`]?: K };

function homAddRejectWrite(x: HomAdd): void {
  // @skjs-expect-error Property 'a_d' does not exist on this type
  x.a_d = "d";
}

function homAddRejectNonOptionalRead(x: HomAdd): "d" {
  // @skjs-expect-error Property 'a_d' does not exist on this type
  return x.a_d;
}

// Homomorphic preservation on symbol keys
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type SymHom = { [K in keyof SymSrc as K]: boolean };

function symHomReadonlyPreserved(x: SymHom): void {
  x[symB] = true;
}

function symHomOptionalPreserved(x: SymHom): boolean {
  return x[symB];
}

function symHomMutableRequired(x: SymHom): boolean {
  x[symA] = false;
  return x[symA];
}

// 11. Homomorphic key collision merges modifiers soundly (order-independent):
//     readonly if ANY contributing key is readonly; optional if ANY is optional.
type CollideModSrc = { readonly a: number; b: string };
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type CollideModRo = { [K in keyof CollideModSrc as "x"]: K };

function collideModRoRejectWrite(x: CollideModRo): void {
  // @skjs-expect-error Property 'x' does not exist on this type
  x.x = "a";
}

type CollideOptSrc = { a?: number; b: string };
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type CollideModOpt = { [K in keyof CollideOptSrc as "x"]: K };

function collideModOptRead(x: CollideModOpt): "a" | "b" {
  // @skjs-expect-error Property 'x' does not exist on this type
  return x.x;
}

// 12. Generic alias using `as` key remapping (Omit-by-key / PrefixKeys)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type PrefixKeys<T> = { [K in keyof T as `p_${K & string}`]: K };

function prefixKeysUse(x: PrefixKeys<HomSrc>): void {
  // @skjs-expect-error Cannot access a property on type 'PrefixKeys<HomSrc>'
  const _d: "d" = x.p_d;
}

function prefixKeysReadonly(x: PrefixKeys<HomSrc>): void {
  // @skjs-expect-error Cannot access a property on type 'PrefixKeys<HomSrc>'
  x.p_a = "a";
}

type OmitKeys<T, Drop> = {
  // @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
  [K in keyof T as K extends Drop ? never : K]: K;
};

function omitKeysUse(x: OmitKeys<HomSrc, "c" | "d">): "a" {
  // @skjs-expect-error Cannot access a property on type 'OmitKeys<HomSrc, "c" | "d">'
  return x.a;
}

function omitKeysDropped(x: OmitKeys<HomSrc, "c" | "d">): unknown {
  // @skjs-expect-error Cannot access a property on type 'OmitKeys<HomSrc, "c" | "d">'
  return x.c;
}

// 13. Remapping to an index signature (`as string` / `as number` / `as symbol`)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type LitToStrIdx = { [K in "a" | "b" as string]: K };

function litToStrIdxAccept(x: LitToStrIdx): "a" | "b" | undefined {
  // @skjs-expect-error Property 'any' does not exist on this type
  return x["any"];
}

function litToStrIdxWrite(x: LitToStrIdx): void {
  // @skjs-expect-error Property 'any' does not exist on this type
  x["any"] = "a";
  x["other"] = "b";
}

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type LitToRoStrIdx = { readonly [K in "a" | "b" as string]: K };

function litToRoStrIdxRejectWrite(x: LitToRoStrIdx): void {
  // @skjs-expect-error Property 'any' does not exist on this type
  x["any"] = "a";
}

// 14. Remapping from an index signature (`K in string as ...`)
// @skjs-expect-error Cannot find type 'SKJS_unsupported_key_type_reference_in_mapped_type_value'
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type StrIdxToConst = { [K in string as "x"]: K };

function strIdxToConstRead(x: StrIdxToConst): string {
  return x.x;
}

function strIdxToConstTooNarrow(x: StrIdxToConst): "x" {
  return x.x;
}

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type StrIdxDrop = { [K in string as never]: number };

function strIdxDropAccept(): StrIdxDrop {
  return {};
}

// 15. Invalid / unsupported `as` key shapes — must error cleanly!
// Non-key type in `as`
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type BadAsBool = { [K in "a" as boolean]: number };

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type BadAsObj = { [K in "a" as { x: number }]: number };

// Abstract key type in `as` (type parameter not instantiated to concrete key)
function abstractAsKey<NewK extends string>(): {
  // @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
  [K in "a" as NewK]: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

// Abstract conditional in `as` (cannot be decided statically)
function abstractCondAs<Drop extends string>(): {
  // @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
  [K in "a" | "b" as K extends Drop ? never : K]: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

// 16. Circular type alias detection through `as` clause and mapped key constraint
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type CircInAs = { [K in "a" as CircInAs]: number };

// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
// @skjs-expect-error This mapped type key shape is not yet supported by SKJS
type CircInConstraint = { [K in CircInConstraint as "a"]: number };

// Recursive value type is deferred (valid, NOT circular!)
// @skjs-expect-error Mapped type 'as' clauses are not yet supported by SKJS
type DeferredValue = { [K in "a" as "next"]?: DeferredValue };

function deferredValueAccept(): DeferredValue {
  return { next: {} };
}
