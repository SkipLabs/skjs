// Regression tests for soundness of intersected object slots (follow-ups to
// #800 / PR #1167):
//
// 1. Collapsing `set` to `never` while keeping an uninhabited branch alive
//    breaks `expand(A & B) <: B`, letting the `TInter` shortcut launder
//    `Closed<{}>` or `{ readonly a?: never }` into a mutable view.
// 2. Unlinked get/set TVars on synthetic object-literal indexes let `{}`
//    inhabit self-inconsistent index and optional-field slots (`!(set <: get)`),
//    causing runtime type confusion with zero casts.
// 3. `TIndexes::interWith` must not intersect a branch's own residual
//    `stringIndex` into its own `numberIndex`.

type NeverIdx = { [k: string]: never };
type NumIdx = { [k: string]: number };
type OptNum = { a?: number };
type OptStr = { a?: string };

declare const sym: unique symbol;

// ============================================================================
// 1. TInter shortcut laundering (PR #1167 regression — pinned pre-fix)
// ============================================================================

function exploitPR1167(): string {
  const closed: Closed<{}> = {};
  // Pre-fix: TInter(NeverIdx, NumIdx) expands to { readonly [k: string]: never },
  // which Closed<{}> satisfies; the TInter shortcut then accepts `b` as NumIdx.
  const wrapped: { readonly box: NeverIdx } & { readonly box: NumIdx } = {
    box: closed,
  };
  const b = wrapped.box;
  const m: NumIdx = b;
  m.evil = 42;
  const s: { readonly [k: string]: string } = closed;
  const v = s.evil;
  if (v !== undefined) {
    return v.toUpperCase();
  }
  return "";
}

function exploitOptNumStr(): string {
  const empty: { readonly a?: never } = {};
  // Pre-fix: TInter(OptNum, OptStr) expands to { readonly a?: never }, which
  // `empty` satisfies; the TInter shortcut then accepts it as both OptNum and OptStr.
  const wrapped: { readonly box: OptNum } & { readonly box: OptStr } = {
    box: empty,
  };
  const m: OptNum = wrapped.box;
  m.a = 42;
  const s: OptStr = wrapped.box;
  const v = s.a;
  if (v !== undefined) {
    return v.toUpperCase();
  }
  return "";
}

function exploitClosedNumIdx(): void {
  const closed: Closed<{ a: number }> = { a: 1 };
  // Pre-fix: Closed<{ a: number }> & NumIdx expands to Closed<{ a: number }>,
  // letting the TInter shortcut launder `closed` into mutable NumIdx.
  const wrapped: { readonly box: Closed<{ a: number }> } & {
    readonly box: NumIdx;
  } = { box: closed };
  const m: NumIdx = wrapped.box;
  m.evil = 42;
}

// ============================================================================
// 2. Non-bottom overlapping index intersections inhabited by `{}` (pinned pre-fix)
// ============================================================================

function exploitOverlapStringIndex(): boolean {
  // Pre-fix: `{}` inhabits get = number, set = number | string | boolean.
  const x: { [k: string]: number | string } & {
    [k: string]: number | boolean;
  } = {};
  const m: { [k: string]: number | string } = x;
  m.b = "oops";
  const r: { readonly [k: string]: number | boolean } = x;
  const v = r.b;
  if (v !== undefined && typeof v !== "number") {
    return v;
  }
  return false;
}

function exploitWritableReadonlyStringIndex(): number {
  // Pre-fix: `{}` inhabits get = number, set = number | string.
  const x: { [k: string]: number | string } & { readonly [k: string]: number } =
    {};
  x.b = "oops";
  const v = x.b;
  if (v !== undefined) {
    return v;
  }
  return 0;
}

function exploitOverlapNumberIndex(): number {
  // Pre-fix: `{}` inhabits get = number, set = number | string.
  const x: { [k: number]: number | string } & { readonly [k: number]: number } =
    {};
  x[0] = "oops";
  const v = x[0];
  if (v !== undefined) {
    return v;
  }
  return 0;
}

function exploitOverlapSymbolIndex(): number {
  // Pre-fix: `{}` inhabits get = number, set = number | string.
  const x: { [k: symbol]: number | string } & { readonly [k: symbol]: number } =
    {};
  x[sym] = "oops";
  const v = x[sym];
  if (v !== undefined) {
    return v;
  }
  return 0;
}

function exploitCrossStringAndNumberIndex(
  x: { [k: string]: number | string } & {
    [k: number]: number | boolean;
  },
): number {
  // Pre-fix: accepted even though numberIndex has get = number, set = number | string | boolean.
  x[0] = "oops";
  const v = x[0];
  if (v !== undefined) {
    return v;
  }
  return 0;
}

function testParamOverlapWrite(
  x: { [k: string]: number | string } & { readonly [k: string]: number },
): void {
  // Pre-fix: accepted even though tsc rejects writing string to number.
  x.b = "oops";
}

// ============================================================================
// 3. Optional named fields and generic/interface slots inhabited by `{}` (pinned pre-fix)
// ============================================================================

function exploitOptOverlap(): boolean {
  // Pre-fix: synthetic index skips checking optional target field consistency.
  const x: { a?: number | string } & { a?: number | boolean } = {};
  const m: { a?: number | string } = x;
  m.a = "oops";
  const r: { readonly a?: number | boolean } = x;
  const v = r.a;
  if (v !== undefined && typeof v !== "number") {
    return v;
  }
  return false;
}

function exploitOptWritableReadonly(): number {
  // Pre-fix: synthetic index skips checking optional target field consistency.
  const x: { a?: number | string } & { readonly a?: number } = {};
  x.a = "oops";
  const v = x.a;
  if (v !== undefined) {
    return v;
  }
  return 0;
}

function exploitGenericOverlapIndex<T>(): { [k: string]: T } & {
  [k: string]: number;
} {
  // Pre-fix: `{}` inhabits `{ [k: string]: T } & { [k: string]: number }` for arbitrary T.
  return {};
}

function exploitGenericNeverIndex<T>(): { [k: string]: T } & {
  [k: string]: never;
} {
  // Pre-fix: `{}` inhabits `{ [k: string]: T } & { [k: string]: never }` for arbitrary T.
  return {};
}

interface AIdx {
  [k: string]: number | string;
}
interface BIdx {
  [k: string]: number | boolean;
}
interface CIdx extends AIdx, BIdx {}

function exploitInterfaceExtendsOverlap(): boolean {
  // Pre-fix: `{}` inhabits CIdx whose merged index has get = number, set = number | string | boolean.
  const x: CIdx = {};
  const m: AIdx = x;
  m.b = "oops";
  const r: { readonly [k: string]: number | boolean } = x;
  const v = r.b;
  if (v !== undefined && typeof v !== "number") {
    return v;
  }
  return false;
}

// ============================================================================
// 4. Residual stringIndex + numberIndex on the same branch (pinned pre-fix)
// ============================================================================

function testResidualStringAndNumberIndex(): number {
  // Pre-fix: TIndexes::interWith intersects side 1's own residual stringIndex
  // (`never`) into its own numberIndex (`number`), turning numberIndex into never.
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: { [k: string]: never; [k: number]: number } & {
    readonly [k: number]: number;
  } = { 0: 42 };
  // @skjs-expect-error Property '0' does not exist on this type
  return x[0] ?? 0;
}

// ============================================================================
// 5. Valid uses that must keep working
// ============================================================================

function testBothReadonlyDisjointIndexesInhabited(): void {
  const closed: Closed<{}> = {};
  const x: { readonly [k: string]: number } & { readonly [k: string]: string } =
    closed;
  const y: { readonly [k: string]: number } & { readonly [k: string]: string } =
    {};
}

function testClosedWithReadonlyIndexInhabited(): void {
  const closed: Closed<{ a: number }> = { a: 1 };
  const x: Closed<{ a: number }> & { readonly [k: string]: number } = closed;
}

function testWritableWithWiderReadonlyIndexInhabited(): void {
  const x: { [k: string]: number } & { readonly [k: string]: unknown } = {};
  x.a = 1;
  const m: { [k: string]: number } = x;
  m.b = 2;
}

function takeGenericNever<T>(
  x: { [k: string]: T } & { [k: string]: never },
): void {}

function testGenericNeverInstantiatedWithNever(): void {
  const closed: Closed<{}> = {};
  takeGenericNever<never>(closed);
}

function takeGenericSame<T>(
  x: { [k: string]: T } & { [k: string]: number },
): void {}

function testGenericSameInstantiatedWithNumber(): void {
  const m: { [k: string]: number } = { a: 1 };
  takeGenericSame<number>(m);
}

function testClosedLiteralOmittedOptionalFieldStillAccepted(): void {
  const x: { b?: string; c?: number } = { b: "hi" };
}
