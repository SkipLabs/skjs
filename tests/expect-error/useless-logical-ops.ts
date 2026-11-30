// Pinning tests for SkipLabs/skjs#1230:
// Unnecessary / constant-operand logical `&&` and `||` expressions.
// Currently (before the fix) none of the redundant logical expressions below
// emit a warning; the follow-up fix commit flips them to @skjs-expect-warning.

// --- Constant-boolean right operand with boolean left operand ---

function boolAndTrue(b: boolean): boolean {
  return b && true;
}

function boolAndFalse(b: boolean): boolean {
  return b && false;
}

function boolOrFalse(b: boolean): boolean {
  return b || false;
}

function boolOrTrue(b: boolean): boolean {
  return b || true;
}

function comparisonAndTrue(x: number): boolean {
  return x === 1 && true;
}

function typeofOrFalse(x: number | string): boolean {
  return typeof x === "string" || false;
}

function chainedUseless(b: boolean): boolean {
  return (b && true) || false;
}

function selfAndSelf(b: boolean): boolean {
  // In the RHS of `b && b`, `b` is narrowed to `true`.
  return b && b;
}

function selfOrSelf(b: boolean): boolean {
  // In the RHS of `b || b`, `b` is narrowed to `false`.
  return b || b;
}

function constBoolRhs(b: boolean): boolean {
  const ALWAYS_TRUE = true;
  const ALWAYS_FALSE = false;
  const r1 = b && ALWAYS_TRUE;
  const r2 = b || ALWAYS_FALSE;
  return r1 && r2;
}

// --- Constant-boolean left operand ---

function trueAndBool(b: boolean): boolean {
  return true && b;
}

function falseAndBool(b: boolean): boolean {
  return false && b;
}

function trueOrBool(b: boolean): boolean {
  return true || b;
}

function falseOrBool(b: boolean): boolean {
  return false || b;
}

function bothConstAnd(): boolean {
  // Only one warning should be emitted (on the left operand), not two.
  return true && false;
}

function bothConstOr(): boolean {
  // Only one warning should be emitted (on the left operand), not two.
  return false || true;
}

function constFlagLhs(b: boolean): boolean {
  const FLAG_ON = true;
  const FLAG_OFF = false;
  const r1 = FLAG_ON && b;
  const r2 = FLAG_OFF || b;
  return r1 && r2;
}

function trueAndValue(n: number): number {
  return true && n;
}

function falseOrValue(s: string): string {
  return false || s;
}

function narrowedBoolLhs(b: boolean, other: boolean): boolean {
  if (b) {
    return b && other;
  }
  return b || other;
}

// --- Non-warning cases (must stay silent before and after the fix) ---

function nullableObjAndTrue(obj: { a: number } | null): null | true {
  // Converts truthy object to `true`, preserving `null`.
  return obj && true;
}

function nullableObjOrFalse(
  obj: { a: number } | undefined,
): { a: number } | false {
  // Genuine fallback to `false` when `obj` is `undefined`.
  return obj || false;
}

function stringFallback(s: string): string {
  return s || "default";
}

function objectFallback(o: { a: number } | null): { a: number } {
  return o || { a: 0 };
}

function normalBooleans(b1: boolean, b2: boolean): boolean {
  return (b1 && b2) || (!b1 && !b2);
}

function neverRhsAnd(b: boolean, fail: () => never): boolean {
  return b && fail();
}

function neverRhsOr(b: boolean, fail: () => never): boolean {
  return b || fail();
}

function neverLhsAnd(b: boolean, fail: () => never): boolean {
  return fail() && b;
}

function neverLhsOr(b: boolean, fail: () => never): boolean {
  return fail() || b;
}

function logicalAssignmentStaysSilent(b: boolean): boolean {
  let x = b;
  x ||= true;
  x &&= false;
  return x;
}

function genericBoolean<T extends boolean>(x: T, y: boolean): boolean {
  return x && y;
}

function alreadyErroredLhs(
  o: { a: number },
  fallback: { a: number },
): { a: number } {
  // In `safe` mode `checkCondition` already rejects always-truthy objects;
  // do not also emit a redundant warning on the same operator.
  // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
  return o || fallback;
}
