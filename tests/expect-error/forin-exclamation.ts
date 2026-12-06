///////////////////////////////////////////////////////////////////////////////
// Tests for safe v[k]! inside for-in loops
///////////////////////////////////////////////////////////////////////////////

///////////////////////////////////////////////////////////////////////////////
// Safe cases: v[k]! at start of for-in loop body (no side effects before it)
///////////////////////////////////////////////////////////////////////////////

function testForInBasic(v: { [key: string]: number }): void {
  for (const k in v) {
    const val: number = v[k]!;
  }
}

function testForInDotAccess(obj: { field: { [key: string]: number } }): void {
  for (const k in obj.field) {
    const val: number = obj.field[k]!;
  }
}

function testForInDeepDotAccess(a: {
  b: { c: { [key: string]: number } };
}): void {
  for (const k in a.b.c) {
    const val: number = a.b.c[k]!;
  }
}

function testForInThenCall(v: { [key: string]: number }): void {
  for (const k in v) {
    const val: number = v[k]!;
    someFunc();
  }
}

///////////////////////////////////////////////////////////////////////////////
// Unsafe cases: v[k]! after side effects in for-in loop
///////////////////////////////////////////////////////////////////////////////

function testForInAfterCall(v: { [key: string]: number }): void {
  for (const k in v) {
    someFunc();
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
  }
}

function testForInAfterNew(v: { [key: string]: number }): void {
  for (const k in v) {
    const _x = new SomeClass();
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
  }
}

function testForInDotAccessAfterCall(obj: {
  field: { [key: string]: number };
}): void {
  for (const k in obj.field) {
    someFunc();
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = obj.field[k]!;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Still-banned cases: not a for-in v[k]! pattern
///////////////////////////////////////////////////////////////////////////////

function testForInWrongObject(
  v: { [key: string]: number },
  w: { [key: string]: number },
): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed
    const val: number = w[k]!;
  }
}

function testForInObjectMismatch(
  v: { [key: string]: number },
  v2: { [key: string]: number },
): void {
  for (const x in v2) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed
    const val: number = v[x]!;
  }
}

function testRegularExclamation(x: number | null): number {
  // @skjs-expect-error The non-null assertion operator '!' is not allowed
  return x!;
}

function testForOfExclamation(v: { [key: string]: number }): void {
  const arr: (number | null)[] = [1, null, 3];
  for (const x of arr) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed
    const val: number = x!;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Nested for-in loops
///////////////////////////////////////////////////////////////////////////////

function testNestedSafe(
  v1: { [key: string]: number },
  v2: { [key: string]: number },
): void {
  for (const x1 in v1) {
    const a1: number = v1[x1]!;
    for (const x2 in v2) {
      const a2: number = v2[x2]!;
    }
  }
}

function testNestedInnerCallTaintsOuter(
  v1: { [key: string]: number },
  v2: { [key: string]: number },
): void {
  for (const x1 in v1) {
    for (const x2 in v2) {
      someFunc();
    }
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const a1: number = v1[x1]!;
  }
}

function testNestedInnerCallInnerStillSafe(
  v1: { [key: string]: number },
  v2: { [key: string]: number },
): void {
  for (const x1 in v1) {
    for (const x2 in v2) {
      const a2: number = v2[x2]!;
      someFunc();
    }
  }
}

///////////////////////////////////////////////////////////////////////////////
// Method call on iterable (caught — it's a Call expression)
///////////////////////////////////////////////////////////////////////////////

function testForInCallWithIterable(v: { [key: string]: number }): void {
  for (const k in v) {
    mutate(v);
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
  }
}

function testForInCallWithIterableThenSafe(v: { [key: string]: number }): void {
  for (const k in v) {
    const val: number = v[k]!;
    mutate(v);
  }
}

///////////////////////////////////////////////////////////////////////////////
// Assignments between loop head and v[k]!
///////////////////////////////////////////////////////////////////////////////

function testForInUnrelatedAssignment(v: { [key: string]: number }): void {
  for (const k in v) {
    let _y: number = 5;
    // Safe: unrelated assignment doesn't affect v
    const val: number = v[k]!;
  }
}

function testForInUnrelatedAssignment2(v: { [key: string]: number }): void {
  let y: number = 4;
  for (const k in v) {
    // Safe: unrelated assignment doesn't affect v but SKJS is too conservative
    y = 5;
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
  }
}

function testForInReassignIterable(
  v: { [key: string]: number },
  other: { [key: string]: number },
): void {
  for (const k in v) {
    v = other;
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
  }
}

function testForInAssignToIterableProperty(v: { [key: string]: number }): void {
  for (const k in v) {
    v[k] = 5;
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Soundness: v[k]! in for-in must only drop synthetic absence `undefined`,
// never explicit `null`, explicit `undefined`, or `unknown` from index
// signatures, reachable named fields, or dual number indexes.
///////////////////////////////////////////////////////////////////////////////

// Positive cases: named fields / exact optional fields / non-nullish values
function testForInWithNamedFieldSafe(v: {
  a: string;
  [k: string]: number;
}): void {
  for (const k in v) {
    const val: number | string = v[k]!;
  }
}

function testForInWithExactOptionalFieldSafe(v: {
  a?: string;
  [k: string]: number;
}): void {
  for (const k in v) {
    // Under exact optionality, if key "a" is present it holds `string`, not `undefined`
    const val: number | string = v[k]!;
  }
}

function testForInDualIndexSafe(v: {
  [k: string]: number;
  [k: number]: string;
}): void {
  for (const k in v) {
    const val: number | string = v[k]!;
  }
}

function testForInTypeParamSafe<T>(v: { [k: string]: T }): void {
  for (const k in v) {
    const val: T = v[k]!;
  }
}

// Warning cases: safe because the target type already accepts the value
// without narrowing the binding to the stripped type.
function testForInUnknownUnnecessaryWarn(v: { [k: string]: unknown }): void {
  for (const k in v) {
    // @skjs-expect-warning This '!' is unnecessary here; remove '!'
    const val: unknown = v[k]!;
  }
}

function testForInNullableAtNullableTypeWarn(v: {
  [k: string]: number | null;
}): void {
  for (const k in v) {
    // @skjs-expect-warning The non-null assertion operator '!' may drop 'null', though the target type accepts it
    const val: number | null = v[k]!;
    // Binding keeps its annotated type `number | null`, so null misuse is still caught
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const _n: number = val;
  }
}

function testForInUndefinedAtUndefinedTypeWarn(v: {
  [k: string]: number | undefined;
}): void {
  for (const k in v) {
    // @skjs-expect-warning This '!' is unnecessary here; remove '!'
    const val: number | undefined = v[k]!;
  }
}

function testForInNullableAtNullableOrUndefinedWarn(v: {
  [k: string]: number | null;
}): void {
  for (const k in v) {
    // @skjs-expect-warning This '!' is unnecessary here; remove '!'
    const val: number | null | undefined = v[k]!;
  }
}

function testForInNonNullishAtUndefinedTargetWarn(v: {
  [k: string]: number;
}): void {
  for (const k in v) {
    // @skjs-expect-warning This '!' is unnecessary here; remove '!'
    const val: number | undefined = v[k]!;
  }
}

function testForInReturnUnknownUnnecessaryWarn(v: {
  [k: string]: unknown;
}): unknown {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const k in v) {
    // @skjs-expect-warning This '!' is unnecessary here; remove '!'
    return v[k]!;
  }
  return undefined;
}

function testForInReturnNullableWarn(v: {
  [k: string]: number | null;
}): number | null {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const k in v) {
    // @skjs-expect-warning The non-null assertion operator '!' may drop 'null', though the target type accepts it
    return v[k]!;
  }
  return null;
}

function testForInReturnNullableUnsound(v: {
  [k: string]: number | null;
}): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    return v[k]!;
  }
  return 0;
}

function testForInAssignToNullableStillErrors(v: {
  [k: string]: number | null;
}): void {
  let x: number | null = null;
  for (const k in v) {
    // Assignment marks the loop impure and narrows `x` to the RHS type, so `!` is rejected
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    x = v[k]!;
  }
}

function testForInNestedInAnnotatedExprStillErrors(v: {
  [k: string]: number | null;
}): void {
  for (const k in v) {
    // Target belongs to `+ 1`, not `v[k]!`, so `v[k]!` must remain an error
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: number | null = v[k]! + 1;
  }
}

// Unsound narrowing cases: v[k]! reports that it may drop null / undefined /
// both and continues with the non-nullish type to avoid cascading errors.
function testForInIndexNullableUnsound(v: {
  [k: string]: number | null;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: number = v[k]!;
  }
}

function testForInIndexUndefinedUnsound(v: {
  [k: string]: number | undefined;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'undefined'
    const val: number = v[k]!;
  }
}

function testForInIndexNullAndUndefinedUnsound(v: {
  [k: string]: number | null | undefined;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null' or 'undefined'
    const val: number = v[k]!;
  }
}

function testForInIndexNullableNoCascadingError(v: {
  [k: string]: number | null;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val = v[k]!;
    // Continues as `number`, so downstream uses do not produce cascading errors
    const s: string = val.toFixed();
  }
}

function testForInIndexNullableRealTypeMismatchStillCaught(v: {
  [k: string]: number | null;
}): void {
  for (const k in v) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: string = v[k]!;
  }
}

function testForInIndexUnknownNotObject(v: { [k: string]: unknown }): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null' or 'undefined'
    const val: {} = v[k]!;
  }
}

type UnknownAlias = unknown;
function testForInIndexUnknownAlias(v: { [k: string]: UnknownAlias }): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null' or 'undefined'
    const val: {} = v[k]!;
  }
}

function testForInNamedFieldNullUnsound(v: {
  a: null;
  [k: string]: number;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: number = v[k]!;
  }
}

function testForInNamedFieldUndefinedUnsound(v: {
  a: number | undefined;
  [k: string]: number;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'undefined'
    const val: number = v[k]!;
  }
}

function testForInOptionalFieldExplicitUndefinedUnsound(v: {
  a?: number | undefined;
  [k: string]: number;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'undefined'
    const val: number = v[k]!;
  }
}

function testForInDualIndexNullUnsound(v: {
  [k: string]: number;
  [k: number]: string | null;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: number | string = v[k]!;
  }
}

function testForInDualIndexUndefinedUnsound(v: {
  [k: string]: number;
  [k: number]: string | undefined;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'undefined'
    const val: number | string = v[k]!;
  }
}

function testForInTypeParamNullableUnsound<T>(v: {
  [k: string]: T | null;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: T = v[k]!;
  }
}

function testForInTypeParamUndefinedUnsound<T>(v: {
  [k: string]: T | undefined;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'undefined'
    const val: T = v[k]!;
  }
}

function testForInConstrainedTypeParamNullableUnsound<
  T extends number | null,
>(v: { [k: string]: T }): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: number = v[k]!;
  }
}

function testForInUnionObjectNullableUnsound(
  v: { [k: string]: number } | { [k: string]: string | null },
): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: number | string = v[k]!;
  }
}

function testForInAlwaysNullIndex(v: { [k: string]: null }): void {
  for (const k in v) {
    // @skjs-expect-warning The non-null assertion operator '!' may drop 'null', though the target type accepts it
    const val: null = v[k]!;
  }
}

function testForInAlwaysUndefinedIndex(v: { [k: string]: undefined }): void {
  for (const k in v) {
    // @skjs-expect-warning This '!' is unnecessary here; remove '!'
    const val: undefined = v[k]!;
  }
}

function testForInAlwaysNullOrUndefinedIndex(v: {
  [k: string]: null | undefined;
}): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null' or 'undefined'
    const val: number = v[k]!;
  }
}

function testForInAlwaysNullNotArbitraryType(v: { [k: string]: null }): void {
  for (const k in v) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here because it may drop 'null'
    const val: number = v[k]!;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Helpers (type-only, never called)
///////////////////////////////////////////////////////////////////////////////

declare function someFunc(): void;
declare function mutate(v: object): void;
declare class SomeClass {}
