///////////////////////////////////////////////////////////////////////////////
// Tests for always-true / always-false `typeof` comparisons
// (@typescript-eslint/no-unnecessary-condition)
///////////////////////////////////////////////////////////////////////////////

// Always-true / always-false typeof comparisons (currently NOT warned)

function testTypeofStringAlwaysTrue(x: string): boolean {
  // PIN: currently not warned because `"string"` is a literal operand
  return typeof x === "string";
}

function testTypeofStringAlwaysFalse(x: string): boolean {
  // PIN: currently not warned
  return typeof x !== "string";
}

function testTypeofReversedOrder(x: number): boolean {
  // PIN: currently not warned
  return "number" === typeof x;
}

function testTypeofBooleanAlwaysTrue(x: boolean): boolean {
  // PIN: currently not warned
  return typeof x === "boolean";
}

function testTypeofUndefinedAlwaysTrue(x: undefined): boolean {
  // PIN: currently not warned
  return typeof x === "undefined";
}

function testTypeofNullIsObject(x: null): boolean {
  // PIN: in JS, `typeof null === "object"` is always true
  return typeof x === "object";
}

function testTypeofFunctionAlwaysTrue(f: () => void): boolean {
  // PIN: currently not warned
  return typeof f === "function";
}

function testTypeofStringLiteralUnionAlwaysTrue(x: "a" | "b"): boolean {
  // PIN: declared type is already all-string, so `typeof x === "string"` is always true
  return typeof x === "string";
}

function testTypeofLiteralOperand(): boolean {
  // PIN: currently not warned
  return typeof 42 === "number";
}

// Disjoint typeof comparisons (already warned via SKJS2040)

function testTypeofDisjointAlreadyWarned(x: string): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return typeof x === "number";
}

// Negative controls: must NOT warn

function testTypeofUnionNoWarn(x: string | number): boolean {
  return typeof x === "string";
}

function testTypeofNarrowedElseIfRecheckNoWarn(x: string | number): number {
  let out = 0;
  if (typeof x === "number") {
    out = x;
  } else if (typeof x === "string") {
    out = x.length;
  }
  return out;
}

function testTypeofUnknownNoWarn(x: unknown): boolean {
  return typeof x === "string";
}

function testTypeofGenericNoWarn<T>(x: T): boolean {
  return typeof x === "string";
}

function testTypeofEmptyObjectNoWarn(x: {}): boolean {
  return typeof x === "object";
}

function testTypeofOpenObjectNoWarn(x: { a: number }): boolean {
  return typeof x === "object";
}
