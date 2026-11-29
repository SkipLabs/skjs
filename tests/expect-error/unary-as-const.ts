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
// Currently `asConstExpr` returns `None` for `~`, so `const` bindings widen to
// `number` / `bigint` and `(~<lit>) as const` fails with TS1355.
// Each case gets its own function because SKJS reports only the first fatal
// error per definition.
function bitwiseNotZero(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const n0: -1 = ~0;
}
function bitwiseNotOne(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const n1: -2 = ~1;
}
function bitwiseNotNegOne(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nNeg1: 0 = ~-1;
}
function bitwiseNotNegZero(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nNegZero: -1 = ~-0;
}
function bitwiseNotDouble(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nDouble: 0 = ~~0;
}
function bitwiseNotDoubleFloat(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nDoubleFloat: 1 = ~~1.9;
}
function bitwiseNotFloatPos(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nFloatPos: -2 = ~1.9;
}
function bitwiseNotFloatNeg(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nFloatNeg: 0 = ~-1.9;
}
function bitwiseNotInt32Max(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nInt32Max: -2147483648 = ~2147483647;
}
function bitwiseNotInt32Min(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nInt32Min: 2147483647 = ~-2147483648;
}
function bitwiseNotWrap2e32(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nWrap2e32: -1 = ~4294967296;
}
function bitwiseNotWrapNeg2e32(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nWrapNeg2e32: -1 = ~-4294967296;
}
function bitwiseNotWrapUint32Max(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nWrapUint32Max: 0 = ~4294967295;
}
function bitwiseNotSafeMax(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nSafeMax: 0 = ~9007199254740991;
}
function bitwiseNotSafeMin(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nSafeMin: -2 = ~-9007199254740991;
}
function bitwiseNotHex(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const nHex: -17 = ~0x10;
}
function bitwiseNotInf(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-warning Number literal '1e309' overflows to Infinity
  const nInf: -1 = ~1e309;
}
function bitwiseNotNegInf(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-warning Number literal '1e309' overflows to Infinity
  const nNegInf: -1 = ~-1e309;
}

function bitwiseNotBigZero(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const b0: -1n = ~0n;
}
function bitwiseNotBigOne(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const b1: -2n = ~1n;
}
function bitwiseNotBigNegOne(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bNeg1: 0n = ~-1n;
}
function bitwiseNotBigDouble(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bDouble: 5n = ~~5n;
}
function bitwiseNotBigLargePos(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bLargePos: -900719925474099200000000n = ~900719925474099199999999n;
}
function bitwiseNotBigLargeNeg(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bLargeNeg: 900719925474099199999998n = ~-900719925474099199999999n;
}
function bitwiseNotBigHex(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bHex: -17n = ~0x10n;
}

declare function takeMinusOne(x: -1): void;
declare function takeZero(x: 0): void;
declare function takeMinusOneBig(x: -1n): void;
declare function takeMinusTwoBig(x: -2n): void;

function bitwiseNotAsConstZero(): void {
  // @skjs-expect-error A 'const' assertion can only be applied to a string, number, boolean, array, or object literal
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeMinusOne(~0 as const);
}
function bitwiseNotAsConstNegOne(): void {
  // @skjs-expect-error A 'const' assertion can only be applied to a string, number, boolean, array, or object literal
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeZero(~-1 as const);
}
function bitwiseNotAsConstBigZero(): void {
  // @skjs-expect-error A 'const' assertion can only be applied to a string, number, boolean, array, or object literal
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeMinusOneBig(~0n as const);
}
function bitwiseNotAsConstBigOne(): void {
  // @skjs-expect-error A 'const' assertion can only be applied to a string, number, boolean, array, or object literal
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeMinusTwoBig(~1n as const);
}

// Nested in `as const` object and array literals.
function bitwiseNotInAsConstObjNum(): void {
  const obj = { a: ~0, b: ~1n } as const;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const a: -1 = obj.a;
}
function bitwiseNotInAsConstObjBig(): void {
  const obj = { a: ~0, b: ~1n } as const;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const b: -2n = obj.b;
}
function bitwiseNotInAsConstArrNum(): void {
  // @skjs-expect-warning This 'as const' is unnecessary
  const arr = [~0, ~0n] as const;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const first: -1 = arr[0];
}
function bitwiseNotInAsConstArrBig(): void {
  // @skjs-expect-warning This 'as const' is unnecessary
  const arr = [~0, ~0n] as const;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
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
// top-level const: currently `asConstExpr` returns `None`, so the reference
// falls back to an unconstrained TVar and silently accepts even a wrong literal
// type (`0` for `~0`, `0n` for `~0n`).
const topBitNot = ~0;
const topBitNotUse: -1 = topBitNot;
// FIXME: should reject `topBitNot` (type `-1`) against `0` once `~0` folds.
const topBitNotBad: 0 = topBitNot;
const topBitNotBig = ~0n;
const topBitNotBigUse: -1n = topBitNotBig;
// FIXME: should reject `topBitNotBig` (type `-1n`) against `0n` once `~0n` folds.
const topBitNotBigBad: 0n = topBitNotBig;

// Type inference from object properties
// type PortType = typeof config.port;
// type TimeoutType = typeof config.timeout;
