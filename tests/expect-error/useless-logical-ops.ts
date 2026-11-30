// Tests for SkipLabs/skjs#1230:
// Unnecessary / constant-operand logical `&&` and `||` expressions emit a
// non-fatal warning (`@typescript-eslint/no-unnecessary-condition`).

// --- Constant-boolean right operand with boolean left operand ---

function boolAndTrue(b: boolean): boolean {
  // @skjs-expect-warning This '&&' is unnecessary; the right operand is always 'true', so this evaluates to the left operand
  return b && true;
}

function boolAndFalse(b: boolean): boolean {
  // @skjs-expect-warning This '&&' is unnecessary; the right operand is always 'false', so the result is always 'false'
  return b && false;
}

function boolOrFalse(b: boolean): boolean {
  // @skjs-expect-warning This '||' is unnecessary; the right operand is always 'false', so this evaluates to the left operand
  return b || false;
}

function boolOrTrue(b: boolean): boolean {
  // @skjs-expect-warning This '||' is unnecessary; the right operand is always 'true', so the result is always 'true'
  return b || true;
}

function comparisonAndTrue(x: number): boolean {
  // @skjs-expect-warning This '&&' is unnecessary; the right operand is always 'true', so this evaluates to the left operand
  return x === 1 && true;
}

function typeofOrFalse(x: number | string): boolean {
  // @skjs-expect-warning This '||' is unnecessary; the right operand is always 'false', so this evaluates to the left operand
  return typeof x === "string" || false;
}

function chainedUseless(b: boolean): boolean {
  // @skjs-expect-warning This '&&' is unnecessary; the right operand is always 'true', so this evaluates to the left operand
  // @skjs-expect-warning This '||' is unnecessary; the right operand is always 'false', so this evaluates to the left operand
  return (b && true) || false;
}

function selfAndSelf(b: boolean): boolean {
  // In the RHS of `b && b`, `b` is narrowed to `true`.
  // @skjs-expect-warning This '&&' is unnecessary; the right operand is always 'true', so this evaluates to the left operand
  return b && b;
}

function selfOrSelf(b: boolean): boolean {
  // In the RHS of `b || b`, `b` is narrowed to `false`.
  // @skjs-expect-warning This '||' is unnecessary; the right operand is always 'false', so this evaluates to the left operand
  return b || b;
}

function constBoolRhs(b: boolean): boolean {
  const ALWAYS_TRUE = true;
  const ALWAYS_FALSE = false;
  // @skjs-expect-warning This '&&' is unnecessary; the right operand is always 'true', so this evaluates to the left operand
  const r1 = b && ALWAYS_TRUE;
  // @skjs-expect-warning This '||' is unnecessary; the right operand is always 'false', so this evaluates to the left operand
  const r2 = b || ALWAYS_FALSE;
  return r1 && r2;
}

// --- Constant-boolean left operand ---

function trueAndBool(b: boolean): boolean {
  // @skjs-expect-warning This '&&' is unnecessary; the left operand is always truthy, so the right operand is always evaluated
  return true && b;
}

function falseAndBool(b: boolean): boolean {
  // @skjs-expect-warning This '&&' is unnecessary; the left operand is always falsy, so the right operand is never evaluated
  return false && b;
}

function trueOrBool(b: boolean): boolean {
  // @skjs-expect-warning This '||' is unnecessary; the left operand is always truthy, so the right operand is never evaluated
  return true || b;
}

function falseOrBool(b: boolean): boolean {
  // @skjs-expect-warning This '||' is unnecessary; the left operand is always falsy, so the right operand is always evaluated
  return false || b;
}

function bothConstAnd(): boolean {
  // Only one warning should be emitted (on the left operand), not two.
  // @skjs-expect-warning This '&&' is unnecessary; the left operand is always truthy, so the right operand is always evaluated
  return true && false;
}

function bothConstOr(): boolean {
  // Only one warning should be emitted (on the left operand), not two.
  // @skjs-expect-warning This '||' is unnecessary; the left operand is always falsy, so the right operand is always evaluated
  return false || true;
}

function constFlagLhs(b: boolean): boolean {
  const FLAG_ON = true;
  const FLAG_OFF = false;
  // @skjs-expect-warning This '&&' is unnecessary; the left operand is always truthy, so the right operand is always evaluated
  const r1 = FLAG_ON && b;
  // @skjs-expect-warning This '||' is unnecessary; the left operand is always falsy, so the right operand is always evaluated
  const r2 = FLAG_OFF || b;
  return r1 && r2;
}

function trueAndValue(n: number): number {
  // @skjs-expect-warning This '&&' is unnecessary; the left operand is always truthy, so the right operand is always evaluated
  return true && n;
}

function falseOrValue(s: string): string {
  // @skjs-expect-warning This '||' is unnecessary; the left operand is always falsy, so the right operand is always evaluated
  return false || s;
}

function narrowedBoolLhs(b: boolean, other: boolean): boolean {
  if (b) {
    // @skjs-expect-warning This '&&' is unnecessary; the left operand is always truthy, so the right operand is always evaluated
    return b && other;
  }
  // @skjs-expect-warning This '||' is unnecessary; the left operand is always falsy, so the right operand is always evaluated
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
