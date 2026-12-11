// Test: object literal assigned to indexed type
function testObjLiteralToIndexed(): void {
  const a: { [k: string]: number } = { x: 1, y: 2 };
}

// Test: dual assignment to different indexed types (second should fail)
function testDualIndexedAssignment(): void {
  const a = {};
  const b: { [k: string]: number } = a;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const c: { [k: string]: boolean } = a;
}

// Test: local object growth with type annotation should not grow
function testAnnotatedLocalObject(): void {
  let obj: { x: number } = { x: 1 };
  // @skjs-expect-error Property 'y' does not exist on this type
  obj.y = 2;
}

// Test: property access on object literal still errors for missing fields
function testMissingFieldAccess(): void {
  const obj = { x: 10, y: 20 };
  // @skjs-expect-error Property 'z' does not exist on this type
  const z = obj.z;
}

// Test: object literal with mixed types not assignable to single-type index
function testMixedTypesIndex(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const a: { [k: string]: number } = { x: 1, y: "hello" };
}

// ============================================================================
// Optional fields + index signatures on the super type (closed-object
// encoding `{ ...; [k: string]: never; [s: symbol]: never }`). These super
// types are TS2411-illegal in tsc; SKJS uses residual index semantics (an
// index covers only the keys not named in the type — skjs-rules.md "Index
// Signatures"). A no-spread object literal is a closed object; main accepts a
// fresh, single-view object literal against these closed/residual-index types
// via its existing subtyping (the implicit index of a fresh literal).
//
// The SECOND-VIEW INDEX GATE (this PR) additionally rejects the aliasing hazard
// where an already-used — or loop-escaping — unannotated local object is viewed
// AGAIN at an index-signature type: that second view grants a conflicting index
// capability over a value another view already constrained, so a write through
// one alias is observed at the wrong type through the other. Cases it does not
// cover (named-named same-key widening, generic-escaped index) keep `TODO(#678)`
// markers for the closed-object-literal redesign / a per-key extension.
// ============================================================================

// Accepted: the fresh literal `{}` satisfies the annotation directly — the
// never index has no keys to reject and the optional `a?` is absent.
function testEmptyVsReadonlyOptionalNeverIndex(): void {
  const x: { readonly a?: number; [k: string]: never; [s: symbol]: never } = {};
}

function testProvidedOptionalNeverIndex(): void {
  const x: { readonly a?: number; [k: string]: never; [s: symbol]: never } = {
    a: 1,
  };
}

function testExcessVsNeverIndex(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: { readonly a?: number; [k: string]: never; [s: symbol]: never } = {
    a: 1,
    b: 2,
  };
}

// Accepted: a fresh single-view literal `{}` has no keys, so the never index
// has nothing to reject; the annotation governs the value afterwards.
function testEmptyVsMutableOptionalNeverIndex(): void {
  const x: { a?: number; [k: string]: never; [s: symbol]: never } = {};
}

// Accepted: same as testEmptyVsReadonlyOptionalNeverIndex with a number
// index value.
function testEmptyVsReadonlyOptionalNumberIndex(): void {
  const x: { readonly a?: string; [k: string]: number } = {};
}

// Accepted: a fresh single-view literal `{}` has no keys for the number index
// to constrain.
function testEmptyVsReadonlyOptionalNumberNeverIndex(): void {
  const x: {
    readonly a?: number;
    [k: string]: never;
    [n: number]: never;
    [s: symbol]: never;
  } = {};
}

// Aliasing defense: a mutable optional view may write number at "a"; a later
// boolean-index view would read it as boolean. Must stay rejected.
function testAliasMutableOptionalThenIndex(): void {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: boolean } = t;
}

// Readonly view then mutable-index view of the same local: the first view uses
// `t`; the second, an index view of the now-used local, is rejected by the
// second-view index gate — a boolean index over the same keys `f` reads as
// number would let a write through one alias be read at the wrong type through
// the other.
function testAliasReadonlyOptionalThenIndex(): void {
  const t = {};
  const f: { readonly a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: boolean } = t;
}

// Accepted: two named optional views of disjoint keys (`f` only `a`, `g` only
// `b`). Neither targets an index type, so the second-view gate never fires, and
// disjoint keys mean there is no aliasing hazard — sound to accept.
function testAliasMutableOptionalThenOptional(): void {
  const t = {};
  const f: { a?: number } = t;
  const g: { b?: string } = t;
}

// `b` views `t` at a never index; `c` then grants a mutable `a?: number` where
// `b`'s never index forbids any inhabited value — rejected by the per-key
// second-view gate (`b`'s non-synthetic never index has bottom setter, so the
// mutable `a?: number` view cannot upgrade it).
function testAliasNeverIndexThenMutableOptional(): void {
  const t = {};
  const b: { [k: string]: never } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const c: { a?: number } = t;
}

// Two readonly optional views of disjoint keys: accepted. Both are disjoint
// keys with no overlap against prior recorded views, so there is no aliasing
// hazard — sound to accept.
function testAliasTwoReadonlyOptionals(): void {
  const t = {};
  const f: { readonly a?: number } = t;
  const g: { readonly b?: string } = t;
}

// `f` grants a mutable `a?: number`. Both the widened same-key named view `h`
// (`number | string` is not assignable to `f`'s `number` setter) and the
// subsequent index view `i` are rejected by the second-view gate.
function testAliasWidenedGrantThenIndex(): void {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const h: { a?: number | string } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const i: { [k: string]: number } = t;
}

declare const sk: unique symbol;

function testEmptyVsReadonlySymbolOptionalNeverIndex(): void {
  const x: {
    readonly [sk]?: number;
    [k: string]: never;
    [s: symbol]: never;
  } = {};
}

// Accepted, uniformly with testEmptyVsMutableOptionalNeverIndex: a fresh
// single-view literal `{}` has no symbol keys for the never symbol index to
// reject.
function testEmptyVsMutableSymbolOptionalNeverIndex(): void {
  const x: { [sk]?: number; [k: string]: never; [s: symbol]: never } = {};
}

// Symbol analog: after the symbol-optional view uses `t`, the symbol-index view
// `g` is rejected by the second-view index gate.
function testAliasMutableSymbolOptionalThenIndex(): void {
  const t = {};
  const f: { [sk]?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [s: symbol]: string } = t;
}

// ============================================================================
// Per-key / never-index local-object view soundness matrix (#678):
// index-then-optional, optional-then-never-index, named-named same-key
// conflicts/widenings/upgrades, symbol-key analogs, nullable-union indexes,
// and sound compatible views.
// ============================================================================

// `b` views `t` at a mutable number index; `c` then grants a conflicting
// mutable string optional on `a` (writing "boom" through `c` corrupts `b["a"]`).
function testAliasIndexThenConflictingOptional(): void {
  const t = {};
  const b: { [k: string]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const c: { a?: string } = t;
}

// `b` views `t` at a mutable number index; `c` widens `a` to `number | string`.
function testAliasIndexThenWidenedOptional(): void {
  const t = {};
  const b: { [k: string]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const c: { a?: number | string } = t;
}

// `b` views `t` at a mutable number index; compatible same-type mutable or
// wider readonly optional views on `a` are sound and stay accepted.
function testAliasIndexThenCompatibleOptionals(): void {
  const t = {};
  const b: { [k: string]: number } = t;
  const c: { a?: number } = t;
  const d: { readonly a?: number | string } = t;
}

// `b` views `t` at a readonly number index; a mutable optional on `a` upgrades
// readonly to mutable and must be rejected.
function testAliasReadonlyIndexThenMutableOptional(): void {
  const t = {};
  const b: { readonly [k: string]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const c: { a?: number } = t;
}

// `b` views `t` at a never index; a readonly optional on `a` only reads
// absent keys (undefined), which is sound and stays accepted.
function testAliasNeverIndexThenReadonlyOptional(): void {
  const t = {};
  const b: { [k: string]: never } = t;
  const c: { readonly a?: number } = t;
}

// `f` grants a mutable `a?: number`; viewing `t` at a never index afterwards
// claims all keys are absent even though `f.a = 1` can populate `a` — unsound.
function testAliasMutableOptionalThenNeverIndex(): void {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: never } = t;
}

// `b` views `t` at a never index; a subsequent readonly index view is sound
// (`never <: number`), whereas a mutable index view must be rejected.
function testAliasNeverIndexThenReadonlyIndex(): void {
  const t = {};
  const b: { [k: string]: never } = t;
  const c: { readonly [k: string]: number } = t;
}

function testAliasNeverIndexThenMutableIndex(): void {
  const t = {};
  const b: { [k: string]: never } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const d: { [k: string]: number } = t;
}

// Named-named same-key conflicting mutable optionals: `f` writes `number`,
// `g` reads `string | undefined` — unsound.
function testAliasSameKeyConflictingOptionals(): void {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { a?: string } = t;
}

// Named-named readonly optional followed by mutable optional on the same key:
// upgrading readonly to mutable on a previously-established readonly contract
// lets `g.a = 1` violate a narrower readonly view (or a readonly-only view).
function testAliasReadonlyOptionalThenMutableOptionalSameKey(): void {
  const t = {};
  const f: { readonly a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { a?: number } = t;
}

// Named-named compatible same-key optional views: identical repeat, mutable to
// readonly, and covariant readonly widening are sound and stay accepted.
function testAliasCompatibleSameKeyOptionals(): void {
  const t = {};
  const f: { a?: number } = t;
  const g: { a?: number } = t;
  const h: { readonly a?: number | string } = t;
}

// Accumulated disjoint named views: `f` claims `a`, `g` claims `b`, then a
// third view conflicting on `b` (not just the first view `a`) must be caught,
// while a compatible view of both `a` and `b` stays accepted.
function testAliasAccumulatedDisjointOptionals(): void {
  const t = {};
  const f: { a?: number } = t;
  const g: { b?: string } = t;
  const ok: { a?: number; b?: string } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const bad: { b?: number } = t;
}

// Symbol-key analogs: never symbol index then mutable symbol optional, and
// named-named same-symbol widening.
function testAliasNeverSymbolIndexThenMutableSymbolOptional(): void {
  const t = {};
  const b: { [s: symbol]: never } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const c: { [sk]?: number } = t;
}

function testAliasSameSymbolWidening(): void {
  const t = {};
  const f: { [sk]?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [sk]?: number | string } = t;
}

// Nullable-union index view: `a` views `t` through `{ [k: string]: number } | null`,
// then `b` widens the index inside a union to `{ [k: string]: number | string } | null`.
// Narrowing `b !== null` and writing a string corrupts `a["x"]`.
function testAliasUnionIndexWidening(): void {
  const t = {};
  const a: { [k: string]: number } | null = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const b: { [k: string]: number | string } | null = t;
}

// ============================================================================
// Probes beyond the optional-field matrix: fresh-literal / local-object index
// views the second-view gate must preserve or knowingly change.
// ============================================================================

// Fresh literal to a MUTABLE indexed annotation: accepted — a fresh single-view
// object literal keeps main's implicit index (the second-view gate never fires
// on a literal RHS, only on a by-reference view of a tracked local).
function testFreshLiteralToMutableIndex(): void {
  const a: { [k: string]: number } = { x: 1, y: 2 };
}

// Conservative over-rejection (a documented limitation of the gate, not a
// soundness requirement). The gate keys on LOUsed, which cannot distinguish a
// benign read from a capability-granting view: any prior use of `t` — here just
// passing it to a function — trips the gate, so the later index view is rejected
// even though this single index view alone would be sound (cf.
// testDualIndexedAssignment, where the first index view is accepted). tsc
// accepts this; SKJS rejects it, consistent with its sound-stricter-than-tsc
// stance.
declare function readOnce<T>(x: T): void;
function testBenignReadThenIndexViewOverRejects(): void {
  const t = {};
  readOnce(t);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: number } = t;
}

// Must stay accepted: nested fresh literal against a nested-index annotation.
function testNestedFreshLiteralToIndex(): void {
  const x: { inner: { [j: string]: number } } = { inner: { a: 1 } };
}

// Must stay accepted: field-driven generic inference from a literal.
declare function takeFieldT<T>(x: { a: T }): T;
function testFieldDrivenInference(): number {
  return takeFieldT({ a: 1 });
}

// Spread literal of a no-index source to an indexed target: rejected on the
// current base and stays rejected (the spread source is width-open; its
// hidden keys are unknown). tsc accepts this unsoundly.
function testSpreadLiteralToIndex(src: { b: boolean }): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: { [k: string]: boolean } = { ...src };
}

// Array of fresh literals to Array<indexed>: accepted — each element is a fresh
// single-view object literal, not a by-reference view of a tracked local, so
// the second-view gate never fires.
function testArrayOfLiteralsToArrayOfIndexed(): void {
  const arr: Array<{ [k: string]: number }> = [{ x: 1 }];
}

// Same index view inside a branch and again after it: the in-branch view `f`
// records its index view on `t`, and the post-branch view `g` is a compatible
// repeat (`prevView <: annot`), so both are accepted soundly.
function testSameViewInBranchThenAfter(c: boolean): void {
  const t = {};
  if (c) {
    const f: { [k: string]: number } = t;
  }
  const g: { [k: string]: number } = t;
}

// ============================================================================
// Multi-view matrix for #1056: compatible vs. conflicting repeated index views
// of a tracked local object across branches, sequences, mutability, mutations,
// and key kinds.
// ============================================================================

type NumMap = { [k: string]: number };

// Conflicting index view inside a branch and after it: must stay rejected
// (when `c` is true, writing through `g` as string corrupts `f`'s number view).
function testConflictingViewInBranchThenAfter(c: boolean): void {
  const t = {};
  if (c) {
    const f: { [k: string]: number } = t;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: string } = t;
}

// Identical index view in two sibling branches: accepted.
function testSameViewInSiblingBranches(c: boolean): void {
  const t = {};
  if (c) {
    const f: { [k: string]: number } = t;
  } else {
    const g: { [k: string]: number } = t;
  }
}

// Conflicting index view in sibling branches: still rejected conservatively
// (the gate tracks a single recorded index view per tracked local).
function testConflictingViewInSiblingBranches(c: boolean): void {
  const t = {};
  if (c) {
    const f: { [k: string]: number } = t;
  } else {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    // @skjs-expect-error-line2 But this object has already been used here
    const g: { [k: string]: string } = t;
  }
}

// Sequential identical index views: accepted.
function testSequentialSameView(): void {
  const t = {};
  const f: { [k: string]: number } = t;
  const g: { [k: string]: number } = t;
}

// Sequential identical index views where one uses a type alias: accepted.
function testSequentialSameViewViaAlias(): void {
  const t = {};
  const f: NumMap = t;
  const g: { [k: string]: number } = t;
}

// Mutable index view followed by a readonly view of the same type: sound
// (`{ [k: string]: number } <: { readonly [k: string]: number }`).
function testMutableThenReadonlySame(): void {
  const t = {};
  const f: { [k: string]: number } = t;
  const g: { readonly [k: string]: number } = t;
}

// Mutable index view followed by a wider readonly view: sound (writes through
// `f` produce `number`, which `g` soundly reads as `number | string`).
function testMutableThenReadonlyWider(): void {
  const t = {};
  const f: { [k: string]: number } = t;
  const g: { readonly [k: string]: number | string } = t;
}

// Mutable index view followed by a wider MUTABLE view: unsound — writing a
// string through `g` would corrupt `f`'s number view. Must stay rejected.
function testMutableThenMutableWider(): void {
  const t = {};
  const f: { [k: string]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: number | string } = t;
}

// Readonly index view followed by a mutable view of the same type: rejected
// (the first view only established a readonly contract, not a writable one).
function testReadonlyThenMutableSame(): void {
  const t = {};
  const f: { readonly [k: string]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: number } = t;
}

// Readonly index view followed by a wider mutable view: unsound — writing a
// string through `g` corrupts `f`'s number reads. Must stay rejected.
function testReadonlyThenMutableWider(): void {
  const t = {};
  const f: { readonly [k: string]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: number | string } = t;
}

// Readonly index view followed by a wider readonly view: sound.
function testReadonlyThenReadonlyWider(): void {
  const t = {};
  const f: { readonly [k: string]: number } = t;
  const g: { readonly [k: string]: number | string } = t;
}

// Wider readonly index view followed by a narrower readonly view: unsound if
// a third alias or field write populates a `string`. Must stay rejected.
function testReadonlyWiderThenReadonlyNarrower(): void {
  const t = {};
  const f: { readonly [k: string]: number | string } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { readonly [k: string]: number } = t;
}

// Identical repeat with an existing field mutated between views (`t.x` stays
// `number` after the first view widens it, so `t.x = 2` is valid and the
// repeated view stays sound).
function testSameViewWithFieldMutationBetween(): void {
  const t = { x: 1 };
  const f: { [k: string]: number } = t;
  t.x = 2;
  const g: { [k: string]: number } = t;
}

// Identical repeat after a branch when `t` carries an initialized field.
function testSameViewInBranchWithFieldThenAfter(c: boolean): void {
  const t = { x: 1 };
  if (c) {
    const f: { [k: string]: number } = t;
  }
  const g: { [k: string]: number } = t;
}

// Three views: the first two match, the third conflicts and must still fail.
function testThreeViewsThirdConflicts(c: boolean): void {
  const t = {};
  if (c) {
    const f: { [k: string]: number } = t;
  }
  const g: { [k: string]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const h: { [k: string]: string } = t;
}

// Number index views: identical repeat is sound; string index covers number
// index, while number index does not cover string index.
function testSameNumberIndexView(c: boolean): void {
  const t = {};
  if (c) {
    const f: { [n: number]: number } = t;
  }
  const g: { [n: number]: number } = t;
}

function testStringIndexThenNumberIndex(): void {
  const t = {};
  const f: { [k: string]: number } = t;
  const g: { [n: number]: number } = t;
}

function testNumberIndexThenStringIndex(): void {
  const t = {};
  const f: { [n: number]: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: number } = t;
}

// Symbol index view repeated after a branch: accepted.
function testSameSymbolIndexView(c: boolean): void {
  const t = {};
  if (c) {
    const f: { [s: symbol]: number } = t;
  }
  const g: { [s: symbol]: number } = t;
}

// First view outside a loop, identical repeat inside a loop: still rejected
// by the through-loop arm (conservative general rule — see testViewInsideLoop).
function testLoopViewAfterPriorSameView(): void {
  const t = {};
  const f: { [k: string]: number } = t;
  for (const i of [1, 2]) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    // @skjs-expect-error-line2 But this object is declared outside the loop
    const g: { [k: string]: number } = t;
  }
}

// Index view of an outside-declared local inside a loop: kept as a conservative
// general rule of the second-view index gate's through-loop arm (SkipLabs/skjs#1057).
//
// Why this is a conservative general rule rather than a standalone soundness witness:
//   - A single syntactic index view `const f: A = t` inside a loop evaluates against
//     one fixed static annotation `A` on every iteration, so repeating the view on
//     each iteration grants the same capability each time (and a loop-local `instanceof`
//     hidden witness in `A` is already blocked by `checkHiddenBindingEscape` from
//     escaping into `t`'s outer-scope synthetic index).
//   - Any conflicting second index view inside or after the loop is already rejected
//     by the non-loop arm (`prevView <: annot` fails).
//   - Any pre-view read of `t` inside or before the loop marks `t` as `LOUsed(_, [])`,
//     so the non-loop arm already rejects `f`; any post-view read of `t.x` sees `t.x`'s
//     TVar already widened by `t <: A`; adding a new field inside a loop is already
//     rejected by `SKJSCode(2069)`.
//   - An index view followed by a conflicting named-optional view (e.g. `{ a?: number }`)
//     is already rejected by the per-key second-view gate (`testAliasNeverIndexThenMutableOptional`);
//     likewise a generic closure capturing `t` crosses a function boundary rather than a loop.
//
// Keeping the through-loop arm mirrors the general local-object loop rule (no
// field growth of an outside-declared local inside a loop, `SKJSCode(2069)`):
// annotate `t` at its declaration outside the loop, or declare it inside the loop.
function testViewInsideLoop(): void {
  const t = {};
  for (const i of [1, 2]) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    // @skjs-expect-error-line2 But this object is declared outside the loop
    const f: { [k: string]: number } = t;
  }
}

// ============================================================================
// Aliasing soundness witnesses that any literal-typing design must keep
// rejected: an embedded local viewed through its container, and a through-loop
// view of an outside-declared local. The second-view index gate rejects the
// through-loop case directly; the embedded-container case is rejected by the
// ordinary mutable-field subtype check.
// ============================================================================

// An embedded local keeps its own precise binding: if a view of the
// container grants index writes into it, reading `e.x` at its literal type
// would be unsound (o.a.x = 99; e.x : 1 holding 99).
function testEmbeddedLocalThenContainerView(): void {
  const e = { x: 1 };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { a: { [k: string]: number } } = { a: e };
  o.a.x = 99;
  const z: 1 = e.x;
}

// An index view inside a loop of an outside-declared local is rejected by the
// second-view gate's through-loop arm. Because the gate SKIPS the subtype check
// (rather than failing it), the setter direction never widens `t.x`, so the
// precise post-loop read `t.x : 1` stays sound.
function testThroughLoopViewThenPreciseRead(): void {
  const t = { x: 1 };
  for (const i of [1, 2]) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    // @skjs-expect-error-line2 But this object is declared outside the loop
    const f: { [k: string]: number } = t;
    f.x = 99;
  }
  const z: 1 = t.x;
}

// ============================================================================
// Fresh literal instantiating a generic (unaffected by the second-view gate,
// which only fires on annotated by-reference views of a tracked local).
// ============================================================================

type JsonRec = { [key: string]: JsonRec } | number | string;
declare function processJsonRec<T extends JsonRec>(x: T): T;

// Accepted with an INFERRED type argument: the literal instantiates the type
// parameter; there is no by-reference index view of a tracked local, so the
// second-view gate does not apply.
function testFreshLiteralToInferredJsonGeneric(): void {
  const r = processJsonRec({ name: "test", nested: { value: 42 } });
}

// Rejected with an EXPLICIT type argument: the explicit `{ name: string }` is
// checked directly against the constraint `T extends JsonRec` (TS2344), and a
// named object type is not a subtype of JsonRec. This is unrelated to the
// second-view index gate.
function testFreshLiteralToExplicitJsonGeneric(): void {
  // TODO(#678): main also emits the argument-assignability error below; the
  // redesign's ownership transfer suppresses it, leaving only the constraint error.
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error Type argument does not satisfy the constraint
  const r = processJsonRec<{ name: string }>({ name: "test" });
}

// An object literal (fresh, local variable, nested, or inside an array/tuple)
// escaping through a generic type parameter (`FromGenericCall` /
// `FromGenericInst`) has its synthetic index stripped at the inference grow
// site (or materialized as a real index when freshly bound by the generic's
// own constraint, as in `processJsonRec<T extends JsonRec>`). Subsequent index
// or omitted-optional views on the escaped result are rejected under ordinary
// open-object subtyping.
declare function idObj<T>(x: T): T;
declare function idArr<T>(x: Array<T>): Array<T>;
declare function dupObj<T>(x: T): [T, T];
declare function idHasX<T extends { x: string }>(x: T): T;

class GenericBox<T> {
  value: T;
  constructor(value: T) {
    this.value = value;
  }
}

function testEscapedInferredLiteralStaysClosed(): void {
  const r = idObj({ x: 1 });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { [k: string]: number } = r;
}

function testEscapedInferredLiteralReadonlyIndex(): void {
  const r = idObj({ x: 1 });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { readonly [k: string]: number } = r;
}

function testEscapedLocalObjectVarThroughGeneric(): void {
  const o = { x: 1 };
  const r = idObj(o);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { [k: string]: number } = r;
}

function testEscapedLocalWithPriorResidualIndexThroughGeneric(): void {
  const o = {};
  const c: { a?: number; [k: string]: string } = o;
  const r = idObj(o);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = r;
}

function testEscapedLocalWithPriorResidualIndexThroughConstrainedGeneric(): void {
  const o = { x: "a" };
  const c: { x: string; a?: number; [k: string]: string } = o;
  const r = idHasX(o);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = r;
}

function testEscapedNestedLiteralThroughGeneric(): void {
  const r = idObj({ inner: { x: 1 } });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { [k: string]: number } = r.inner;
}

function testEscapedArrayOfLiteralThroughGeneric(): void {
  const r = idArr([{ x: 1 }]);
  const first = r[0];
  if (first !== undefined) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const v: { [k: string]: number } = first;
  }
}

function testEscapedTupleOfLiteralThroughGeneric(): void {
  const r = idObj([{ x: 1 }]);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { [k: string]: number } = r[0];
}

function testEscapedDupConflictingViews(): void {
  const pair = dupObj({ x: 1 });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const a: { x: number; y?: string } = pair[0];
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const b: { [k: string]: number } = pair[1];
}

function testEscapedLiteralThroughGenericClass(): void {
  const b = new GenericBox({ x: 1 });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { [k: string]: number } = b.value;
}

function testEscapedConstrainedJsonIncompatibleOptional(): void {
  const r = processJsonRec({ name: "test", nested: { value: 42 } });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const a: { name: JsonRec; extra?: boolean } = r;
}

// Legitimate non-escaping / explicit-index / property-access uses stay accepted.
function testEscapedInferredLiteralLegitimateUses(): void {
  const r = idObj({ x: 1 });
  const x: number = r.x;

  const explicit: { [k: string]: number } = idObj<{ [k: string]: number }>({
    x: 1,
  });

  const indexed: { [k: string]: number } = { x: 1 };
  const roundtrip = idObj(indexed);
  const okIndexed: { [k: string]: number } = roundtrip;

  const constObj = idObj({ x: 1 } as const);
  const okReadonly: { readonly [k: string]: number } = constObj;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badMutable: { [k: string]: number } = constObj;

  const json = processJsonRec({ name: "test", nested: { value: 42 } });
  const okJson: JsonRec = json;
}

// ============================================================================
// Residual index + named field identical repeats: in SKJS, index signatures
// are residual (they cover only keys not named on the same object). Repeating
// an identical view with both a named field and a residual index is sound and
// accepted, while dropping the named field so the index now covers that key
// with an incompatible type remains rejected.
// ============================================================================

function testIdenticalResidualStringIndexRepeat(): void {
  const t = {};
  const f: { a?: number; [k: string]: string } = t;
  const g: { a?: number; [k: string]: string } = t;
}

function testIdenticalResidualNeverIndexRepeat(): void {
  const t = {};
  const f: { a?: number; [k: string]: never; [s: symbol]: never } = t;
  const g: { a?: number; [k: string]: never; [s: symbol]: never } = t;
}

function testIdenticalResidualSymbolIndexRepeat(): void {
  const t = {};
  const f: { [sk]?: number; [s: symbol]: string } = t;
  const g: { [sk]?: number; [s: symbol]: string } = t;
}

function testResidualIndexDroppingNamedFieldStillRejected(): void {
  const t = {};
  const f: { a?: number; [k: string]: string } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 But this object has already been used here
  const g: { [k: string]: string } = t;
}

// ============================================================================
// Tracked local-object synthetic-index escape holes (through-function,
// through-loop named optional, unannotated alias, and non-bindType / non-Var
// second-use paths). Synthetic object-literal indexes are stripped on
// escaped/repeated reads of tracked locals, closing all of these witnesses.
// ============================================================================

class LoopHiddenBox<T> {
  v: T;
  read: (x: T) => void;
  constructor(v: T, read: (x: T) => void) {
    this.v = v;
    this.read = read;
  }
}

function useLoopHiddenBox<T>(b: LoopHiddenBox<T>, o: { a?: T }): void {
  if (o.a !== undefined) {
    b.read(o.a);
  } else {
    o.a = b.v;
  }
}

function mutateWideIndexMap(m: { [k: string]: number | string }): void {
  m["x"] = "oops";
}

function writeOptNum(o: { a?: number }): void {
  o.a = 42;
}

function writeWideOptNumOrStr(o: { a?: number | string }): void {
  o.a = "oops";
}

function readStrIndexMap(m: { [k: string]: string }): string {
  const s = m["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

// Generic closure capturing a tracked local can grant conflicting index views
// across calls (a["x"] = 42; b["x"] read as string -> TypeError in Node).
function testThroughFunctionGenericClosureBind(): string {
  const t = {};
  const view = <U>(): { [k: string]: U } => {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    // @skjs-expect-error-line2 But this object is declared outside the function
    const f: { [k: string]: U } = t;
    return f;
  };
  const a = view<number>();
  const b = view<string>();
  a["x"] = 42;
  const s = b["x"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testThroughFunctionGenericClosureReturn(): string {
  const t = {};
  // @skjs-expect-error Type of the callback's returned value is not assignable to the expected return type
  const view = <U>(): { [k: string]: U } => t;
  const a = view<number>();
  const b = view<string>();
  a["x"] = 42;
  const s = b["x"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testThroughFunctionGenericClosureNamedOpt(): string {
  const t = {};
  // @skjs-expect-error Type of the callback's returned value is not assignable to the expected return type
  const view = <U>(): { a?: U } => t;
  const a = view<number>();
  const b = view<string>();
  a.a = 42;
  const s = b.a;
  return s !== undefined ? s.toUpperCase() : "";
}

// Loop-local instanceof hidden witness in a named optional view of an
// outside-declared local: iteration 1 writes T1, iteration 2 reads it as T2.
function testThroughLoopHiddenWitnessNamedOpt(boxes: Array<unknown>): void {
  const t = {};
  for (const b of boxes) {
    if (b instanceof LoopHiddenBox) {
      // @skjs-expect-error Type of value is not assignable to the variable's type annotation
      const f: { a?: typeof b.v } = t;
      if (f.a !== undefined) {
        b.read(f.a);
      } else {
        f.a = b.v;
      }
    }
  }
}

function testThroughLoopHiddenWitnessNamedOptCall(boxes: Array<unknown>): void {
  const t = {};
  for (const b of boxes) {
    if (b instanceof LoopHiddenBox) {
      // @skjs-expect-error Argument is not assignable to the parameter's type
      useLoopHiddenBox(b, t);
    }
  }
}

// Unannotated alias (`const u = t`) before or after another view must not
// bypass the `localObjects`-keyed second-view gate.
function testUnannotatedAliasAfterView(): string {
  const t = {};
  const f: { a?: number } = t;
  const u = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = u;
  f.a = 42;
  const s = g["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testUnannotatedAliasBeforeViews(): string {
  const t = {};
  const u = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = u;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = u;
  f.a = 42;
  const s = g["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

// Non-bindType / non-Var second-use paths must not bypass the second-view gate.
function testSecondViewViaCallMutWide(): string {
  const t = {};
  const f: { [k: string]: number } = t;
  // @skjs-expect-error Argument is not assignable to the parameter's type
  mutateWideIndexMap(t);
  const n = f["x"];
  return n !== undefined ? n.toFixed() : "";
}

function testSecondViewViaTwoCalls(): string {
  const t = {};
  writeOptNum(t);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return readStrIndexMap(t);
}

function testSecondViewViaCallNamedOptWide(): string {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Argument is not assignable to the parameter's type
  writeWideOptNumOrStr(t);
  const n = f.a;
  return n !== undefined ? n.toFixed() : "";
}

function testUnrecordedCallThenAnnotOptional(): string {
  const t = {};
  writeOptNum(t);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { a?: string } = t;
  const s = g.a;
  return s !== undefined ? s.toUpperCase() : "";
}

function testSecondViewViaReturn(): { [k: string]: string } {
  const t = {};
  const f: { a?: number } = t;
  f.a = 42;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return t;
}

function testSecondViewViaAssignment(): string {
  const t = {};
  const f: { a?: number } = t;
  const box: { m: { [k: string]: string } } = { m: {} };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box.m = t;
  f.a = 42;
  const s = box.m["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testSecondViewViaTernary(c: boolean): string {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = c ? t : {};
  f.a = 42;
  const s = g["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testSecondViewViaEmbeddedObject(): string {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { m: { [k: string]: string } } = { m: t };
  f.a = 42;
  const s = o.m["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testSecondViewViaTrackedContainerProp(): string {
  const t = {};
  const o = { a: t };
  const f: { a?: number } = o.a;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = o.a;
  f.a = 42;
  const s = g["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testSecondViewViaTuple(): string {
  const t = {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const pair: [{ a?: number }, { [k: string]: string }] = [t, t];
  pair[0].a = 42;
  const s = pair[1]["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testSecondViewViaAsCast(): string {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  const g = t as { [k: string]: string };
  f.a = 42;
  const s = g["a"];
  return s !== undefined ? s.toUpperCase() : "";
}

function testSecondViewViaSatisfies(): void {
  const t = {};
  const f: { a?: number } = t;
  // @skjs-expect-error Type does not satisfy the expected type
  const g = t satisfies { [k: string]: string };
}

// Legitimate existing-field reads on tracked locals across loops, closures,
// unannotated aliases, and after unrecorded uses must stay accepted.
function testTrackedLocalExistingFieldReadsPreserved(): void {
  const t1 = { x: 1 };
  for (const i of [1, 2]) {
    const f: { x: number } = t1;
  }

  const t2 = { x: 1 };
  const fn = (): { readonly x: number } => t2;

  const t3 = { x: 1 };
  readOnce(t3);
  const f3: { x: number } = t3;

  const t4 = { x: 1 };
  const u4 = t4;
  const f4: { x: number } = u4;
}

// ============================================================================
// Untracked bindings and runtime writes must not retain synthetic indexes:
// only bindings tracked in `localObjects` are guarded by the second-view gate.
// Each witness below aliases one `{}` under `{ a?: number }` and
// `{ [k: string]: string }` and crashes at runtime (`f.a.toFixed()` on `"boom"`).
// ============================================================================

function testUntrackedArrowReturnEscape(): number {
  const mk = () => ({});
  const x = mk();
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

async function testUntrackedAsyncReturnEscape(): Promise<number> {
  const mk = async () => ({});
  const x = await mk();
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

async function testUntrackedSharedPromiseEscape(): Promise<number> {
  const mk = async () => ({});
  const p = mk();
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = await p;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = await p;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

function testUntrackedTernaryEscape(c: boolean): number {
  const x = c ? {} : {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

function testUntrackedLogicalOrEscape(c: boolean): number {
  const x = c || {};
  if (typeof x === "object") {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const f: { a?: number } = x;
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const g: { [k: string]: string } = x;
    g["a"] = "boom";
    return f.a !== undefined ? f.a.toFixed().length : 0;
  }
  return 0;
}

function testUntrackedNullishCoalescingEscape(c: number | null): number {
  const x = c ?? {};
  if (typeof x === "object") {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const f: { a?: number } = x;
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const g: { [k: string]: string } = x;
    g["a"] = "boom";
    return f.a !== undefined ? f.a.toFixed().length : 0;
  }
  return 0;
}

function testUntrackedForOfBindingEscape(c: boolean): number {
  let out = 0;
  for (const el of [c ? {} : {}]) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const f: { a?: number } = el;
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const g: { [k: string]: string } = el;
    g["a"] = "boom";
    out = f.a !== undefined ? f.a.toFixed().length : 0;
  }
  return out;
}

function testUntrackedLetNullReassignEscape(): number {
  let x = null;
  x = {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

function testUntrackedLetUndefinedReassignEscape(): number {
  let x = undefined;
  x = {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

function testUntrackedLetUnionNarrowEscape(): number {
  let x: number | {} = 1;
  x = {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

function testUntrackedLetUnknownNarrowEscape(): number {
  let x: unknown = 1;
  x = {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

function testUntrackedLetOptionalNarrowEscape(): number {
  let x: { a?: number } = {};
  x = {};
  const f: { a?: number } = x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: { [k: string]: string } = x;
  g["a"] = "boom";
  return f.a !== undefined ? f.a.toFixed().length : 0;
}

// Preservation: stripping synthetic indexes on untracked bindings and runtime
// writes preserves declared contracts and concrete named fields.
function testUntrackedDeclaredContractAndFieldsPreserved(): void {
  let m: { [k: string]: number } = {};
  m = { a: 1 };
  const m2: { [k: string]: number } = m;

  let opt: { a?: number } = {};
  opt = {};
  const opt2: { a?: number } = opt;

  const mk = () => ({ a: 1 });
  const r = mk();
  const r2: { a: number } = r;
}
