// Test unary operators with literal types (as const is automatic for const)

// Valid uses - const declarations with explicit literal type annotations
const negNumber: -42 = -42;
const negBigInt: -100n = -100n;
const plusNumber: 42 = +42;

// Object properties with as const where it's needed for non-kind fields
// @skjs-expect-error The type of a top-level constant must be a primitive type, not an object
const config: {
  port: -8080;
  timeout: 3000;
  offset: -100n;
} = {
  // @skjs-expect-warning This 'as const' is unnecessary
  port: -8080 as const,
  // @skjs-expect-warning This 'as const' is unnecessary
  timeout: +3000 as const,
  // @skjs-expect-warning This 'as const' is unnecessary
  offset: -100n as const,
};

// Unary plus on a bigint under 'as const': tsc rejects '+' on a bigint with
// TS2736 in every context, including const assertions (where it adds TS1355).
declare function takeBigLiteral(x: 100n): void;
function plusBigAsConst(): void {
  // @skjs-expect-error Operator '+' cannot be applied to type 'bigint'
  takeBigLiteral(+100n as const);
}

// Bitwise NOT on constant number and bigint literals:
// `asConstExpr` folds `~<lit>` using JS ToInt32 semantics for numbers and
// arbitrary-precision `-(n + 1)` for bigints.
function bitwiseNotZero(): void {
  const n0: -1 = ~0;
}
function bitwiseNotOne(): void {
  const n1: -2 = ~1;
}
function bitwiseNotNegOne(): void {
  const nNeg1: 0 = ~-1;
}
function bitwiseNotNegZero(): void {
  const nNegZero: -1 = ~-0;
}
function bitwiseNotDouble(): void {
  const nDouble: 0 = ~~0;
}
function bitwiseNotDoubleFloat(): void {
  const nDoubleFloat: 1 = ~~1.9;
}
function bitwiseNotFloatPos(): void {
  const nFloatPos: -2 = ~1.9;
}
function bitwiseNotFloatNeg(): void {
  const nFloatNeg: 0 = ~-1.9;
}
function bitwiseNotInt32Max(): void {
  const nInt32Max: -2147483648 = ~2147483647;
}
function bitwiseNotInt32Min(): void {
  const nInt32Min: 2147483647 = ~-2147483648;
}
function bitwiseNotWrap2e32(): void {
  const nWrap2e32: -1 = ~4294967296;
}
function bitwiseNotWrapNeg2e32(): void {
  const nWrapNeg2e32: -1 = ~-4294967296;
}
function bitwiseNotWrapUint32Max(): void {
  const nWrapUint32Max: 0 = ~4294967295;
}
function bitwiseNotSafeMax(): void {
  const nSafeMax: 0 = ~9007199254740991;
}
function bitwiseNotSafeMin(): void {
  const nSafeMin: -2 = ~-9007199254740991;
}
function bitwiseNotHex(): void {
  const nHex: -17 = ~0x10;
}
function bitwiseNotInf(): void {
  // @skjs-expect-warning Number literal '1e309' overflows to Infinity
  const nInf: -1 = ~1e309;
}
function bitwiseNotNegInf(): void {
  // @skjs-expect-warning Number literal '1e309' overflows to Infinity
  const nNegInf: -1 = ~-1e309;
}

function bitwiseNotBigZero(): void {
  const b0: -1n = ~0n;
}
function bitwiseNotBigOne(): void {
  const b1: -2n = ~1n;
}
function bitwiseNotBigNegOne(): void {
  const bNeg1: 0n = ~-1n;
}
function bitwiseNotBigDouble(): void {
  const bDouble: 5n = ~~5n;
}
function bitwiseNotBigLargePos(): void {
  const bLargePos: -900719925474099200000000n = ~900719925474099199999999n;
}
function bitwiseNotBigLargeNeg(): void {
  const bLargeNeg: 900719925474099199999998n = ~-900719925474099199999999n;
}
function bitwiseNotBigHex(): void {
  const bHex: -17n = ~0x10n;
}

declare function takeMinusOne(x: -1): void;
declare function takeZero(x: 0): void;
declare function takeMinusOneBig(x: -1n): void;
declare function takeMinusTwoBig(x: -2n): void;

function bitwiseNotAsConstZero(): void {
  takeMinusOne(~0 as const);
}
function bitwiseNotAsConstNegOne(): void {
  takeZero(~-1 as const);
}
function bitwiseNotAsConstBigZero(): void {
  takeMinusOneBig(~0n as const);
}
function bitwiseNotAsConstBigOne(): void {
  takeMinusTwoBig(~1n as const);
}

// Nested in `as const` object and array literals.
function bitwiseNotInAsConstObjNum(): void {
  const obj = { a: ~0, b: ~1n } as const;
  const a: -1 = obj.a;
}
function bitwiseNotInAsConstObjBig(): void {
  const obj = { a: ~0, b: ~1n } as const;
  const b: -2n = obj.b;
}
function bitwiseNotInAsConstArrNum(): void {
  // @skjs-expect-warning This 'as const' is unnecessary
  const arr = [~0, ~0n] as const;
  const first: -1 = arr[0];
}
function bitwiseNotInAsConstArrBig(): void {
  // @skjs-expect-warning This 'as const' is unnecessary
  const arr = [~0, ~0n] as const;
  const second: -1n = arr[1];
}

// Negative controls: wrong literal type must be rejected, and invalid operand
// types under `~` must still report the unary-operator error.
function bitwiseNotNegativeNumber(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const wrong: 0 = ~0;
}

function bitwiseNotNegativeBigInt(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const wrong: 0n = ~0n;
}

function bitwiseNotInvalidStringAsConst(): void {
  // @skjs-expect-error A 'const' assertion can only be applied to a string, number, boolean, array, or object literal
  // @skjs-expect-error Unary operator '~' cannot be applied to this type
  // @skjs-expect-warning This 'as const' is unnecessary
  const bad = ~"1" as const;
}

function bitwiseNotInvalidBoolAsConst(): void {
  // @skjs-expect-error A 'const' assertion can only be applied to a string, number, boolean, array, or object literal
  // @skjs-expect-error Unary operator '~' cannot be applied to this type
  // @skjs-expect-warning This 'as const' is unnecessary
  const bad = ~true as const;
}

// Non-constant operand under `~`: still rejected by `as const`.
function bitwiseNotNonConstAsConst(x: number): void {
  // @skjs-expect-error A 'const' assertion can only be applied to a string, number, boolean, array, or object literal
  // @skjs-expect-warning This 'as const' is unnecessary
  const bad = ~x as const;
}

// Top-level const with bitwise NOT initializer, referenced from another
// top-level const: `asConstExpr` folds `~0` to `-1` and `~0n` to `-1n`, so
// matching annotations pass and mismatched literal types are rejected.
const topBitNot = ~0;
const topBitNotUse: -1 = topBitNot;
// @skjs-expect-error Type of initializer is not assignable to the declared type annotation
const topBitNotBad: 0 = topBitNot;
const topBitNotBig = ~0n;
const topBitNotBigUse: -1n = topBitNotBig;
// @skjs-expect-error Type of initializer is not assignable to the declared type annotation
const topBitNotBigBad: 0n = topBitNotBig;

// Type inference from object properties
// type PortType = typeof config.port;
// type TimeoutType = typeof config.timeout;
