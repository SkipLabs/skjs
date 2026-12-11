function returningVoid(): void {}

function returningVoid2(): void {
  return;
}

function returningVoid3(): void {
  while (true) {}
}

function returningVoid4(): void {
  throw {};
}

// `return undefined;` from a void function is valid: undefined is the value
// that inhabits void (issue #871).
function returningVoid5(): void {
  return undefined;
}

function returningVoid6(): void {
  return returningVoid();
}

function returningVoid7(): void {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return null;
}

const x: void = returningVoid();

const x2: void = undefined;

// @ts-expect-error Type of initializer is not assignable to the declared type annotation
const x3: void = {};

// @skjs-expect-error The type of a top-level constant must be a primitive type, not an object
const x4: () => void = () => null;

// `undefined` is the one value that inhabits `void`, and tsc accepts it in
// every configuration (issue #871). `null` stays rejected under SKJS's
// strict-null semantics (x3 above, returningVoid7 below).
function assignUndefinedToVoid(): void {
  let x: void;
  x = undefined;
}

function arrowReturningUndefined(): void {
  const f: () => void = () => undefined;
}

// @skjs-expect-error Property access is not allowed on this type
const x5: undefined = returningVoid()["bla"];

// @skjs-expect-error A comparison operand must be a string, number, bigint, or boolean
const x6: boolean = returningVoid() < returningVoid();

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x7: boolean = returningVoid() === returningVoid();

type t = void | undefined; // We may want an error here (see #76)

// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function returningVoidOrNull(): void | null {}

// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function returningVoidOrNumber(): void | number {}

// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function returningVoidOrUndefined(): void | undefined {}

// @ts-expect-error Property access is not allowed on this type
const x8: string | undefined = returningVoid()?.toString();

// @ts-expect-error Property access is not allowed on this type
const x9: string | undefined = returningVoidOrNumber()?.toString();

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x10: number | void = returningVoid() ?? 0;

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x11: number | void = returningVoidOrNumber() ?? 0;

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x12: number | void = returningVoidOrUndefined() ?? 0;

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x13: number | void | null = returningVoidOrNull() ?? 0;

// @skjs-expect-error Type of initializer is not assignable to the declared type annotation
// @ts-expect-error An expression of type void cannot be tested for truthiness
const x14: number | undefined = returningVoid() || 0;

// @skjs-expect-error An expression of type void cannot be tested for truthiness
// @skjs-expect-error Type of initializer is not assignable to the declared type annotation
const x15: number | undefined = returningVoidOrNumber() || 0;

// @skjs-expect-error An expression of type void cannot be tested for truthiness
// @skjs-expect-error Type of initializer is not assignable to the declared type annotation
const x16: number | undefined = returningVoidOrUndefined() || 0;

// @skjs-expect-error An expression of type void cannot be tested for truthiness
const x17: number | void | null = returningVoidOrNull() || 0;

function unsafeInTypescript(
  b: boolean,
  returningVoid: () => void,
): string | void {
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  return (b ? null : returningVoid()) ?? "a";
}
// @skjs-expect-error This expression was expected to be of type 'void'
unsafeInTypescript(false, returningVoidOrNumber);

/* With type parameters */

// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function returningGenericVoid<T>(): T | void {}

function returningConstrainedVoid<T extends void>(): T {}

function returningVoidParam<T extends void>(param: T): void {
  return param;
}

function takesVoidGeneric<T extends void>(param: T): void {}

// The explicit type argument `number` does not satisfy `T extends void`, which
// is reported directly; the resulting parameter is uninhabited, so the argument
// is also rejected.
// @skjs-expect-error Type argument does not satisfy the constraint
// @ts-expect-error Argument is not assignable to the parameter's type
takesVoidGeneric<number>(5);

takesVoidGeneric<void>(returningVoid());

function callGenericVoidFunction<T>(arg: T): void {
  const func = (x: T) => {};
  return func(arg);
}

const result: void = callGenericVoidFunction("test");

type VoidOrT<T> = void | T;

function invalidNullishCoalescing<T>(value: void | T): void | T | null {
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  return value ?? null;
}

function invalidLogicalOr<T>(value: void | T): T {
  // @skjs-expect-error An expression of type void cannot be tested for truthiness
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return value || null;
}

function invalidPropertyAccess<T>(value: void | T): string {
  // @ts-expect-error Cannot access a property on type 'void | T'
  return value.toString();
}

function invalidOptionalChaining<T>(value: void | T): string {
  // @ts-expect-error Cannot access a property on type 'void | T'
  return value?.toString();
}

function invalidComparison<T>(value1: void | T, value2: void | T): boolean {
  // @skjs-expect-error A comparison operand must be a string, number, bigint, or boolean
  return value1 < value2;
}

function invalidArrayAccess<T>(value: void | T): T {
  // @ts-expect-error Cannot access a property on type 'void | T'
  return value[0];
}

function invalidFunctionCall<T>(value: void | T): T {
  // @ts-expect-error This expression is not callable
  return value();
}

function validVoidUnionUsage<T>(value: void | T): boolean {
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  return value === value;
}

function conditionalVoidUnion<T>(condition: boolean, fallback: T): void | T {
  if (condition) {
    return;
  }
  return fallback;
}

interface VoidGenericInterface<T> {
  method(): T | void;
}

class VoidGenericClass<T> implements VoidGenericInterface<T> {
  method(): T | void {
    return;
  }
}

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x18: boolean = typeof returningVoid() === "undefined";

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x19: boolean = typeof returningVoidOrNull() === "undefined";

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x20: boolean = returningVoid() === undefined;

// @skjs-expect-warning An expression of type 'void' cannot be used here
const x21: boolean = returningVoidOrNull() === null;

// @ts-expect-error Operator '+' cannot be applied to these types
const x22: number = returningVoid() + 5;

// @ts-expect-error This operator requires a numeric operand
const x23: number = returningVoid() - 5;

// @ts-expect-error This operator requires a numeric operand
const x24: number = returningVoid() * 5;

// @ts-expect-error This operator requires a numeric operand
const x25: number = returningVoid() / 5;

// @ts-expect-error This operator requires a numeric operand
const x26: number = returningVoid() % 5;

// Additional operations that should be disallowed on void

function testConditionalWithVoid(): number {
  // @ts-expect-error An expression of type void cannot be tested for truthiness
  return returningVoid() ? 1 : 0;
}

function testArithmeticAssignment(): void {
  let x: number = 5;
  // @ts-expect-error Right operand of '+' is not assignable to the left operand's type
  x += returningVoid();
}

// --- void vs undefined in equality narrowing (issue #1041) ---

// void's only runtime value is undefined, so `x === y` with x: void and
// y: undefined is reachable at runtime: the true branch narrows x to
// undefined, not never.
function voidEqualsUndefinedNarrowsToUndefined(
  returningVoid: () => void,
  y: undefined,
): void {
  const x = returningVoid();
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (x === y) {
    __SKJS_show(x, `undefined`);
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = x;
  }
}

function voidUnionEqualsUndefined(x: void | string, y: undefined): void {
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (x === y) {
    __SKJS_show(x, `undefined`);
  }
}

// --- void narrowing soundness (runtime values from `() => T <: () => void`) ---
// Once `() => T <: () => void` is allowed, a value of type `void` may hold any
// runtime value (not just `undefined`). Pinned before fix: SKJS currently
// assumes `void` only holds `undefined` and collapses these reachable branches
// to `never` (or drops `void` from a union).

class VoidBox {
  a: number = 1;
}

class VoidOther {
  b: string = "x";
}

declare function isNumberPred(x: unknown): x is number;
declare function assertNumberPred(x: unknown): asserts x is number;

function voidNarrowingSoundness(
  cb: () => void,
  u: void | string,
  u2: void | string,
  obj: { v: void },
  y: void | VoidOther,
): void {
  // `x === undefined` else-branch / `x !== undefined`: `x` can be non-undefined
  const xEqUndef = cb();
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (xEqUndef === undefined) {
    __SKJS_show(xEqUndef, `undefined`);
  } else {
    __SKJS_show(xEqUndef, `void`);
  }

  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (u !== undefined) {
    __SKJS_show(u, `string | void`);
  }

  // `x === 42` and `obj.v === 42`: reachable when `cb = () => 42`
  const xEqNum = cb();
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (xEqNum === 42) {
    __SKJS_show(xEqNum, `42`);
  }

  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (obj.v === 42) {
    __SKJS_show(obj, `{ get v(): 42; set v(v: void); }`);
  }

  // `typeof x === ...`: `void` can have any runtime typeof tag
  const xTypeofUndef = cb();
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (typeof xTypeofUndef === "undefined") {
    __SKJS_show(xTypeofUndef, `undefined`);
  } else {
    __SKJS_show(xTypeofUndef, `void`);
  }

  const xTypeofNum = cb();
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (typeof xTypeofNum === "number") {
    __SKJS_show(xTypeofNum, `number`);
  } else {
    __SKJS_show(xTypeofNum, `void`);
  }

  const xTypeofObj = cb();
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (typeof xTypeofObj === "object") {
    __SKJS_show(xTypeofObj, `null | {}`);
  } else {
    __SKJS_show(xTypeofObj, `void`);
  }

  const xTypeofFn = cb();
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (typeof xTypeofFn === "function") {
    __SKJS_show(xTypeofFn, `Function`);
  } else {
    __SKJS_show(xTypeofFn, `void`);
  }

  // `Array.isArray(x)`: reachable when `cb = () => [1, 2]`
  const xIsArr = cb();
  if (Array.isArray(xIsArr)) {
    __SKJS_show(xIsArr, `readonly unknown[]`);
  }

  // `instanceof`: reachable when `cb = () => new VoidBox()`
  const xInst = cb();
  if (xInst instanceof VoidBox) {
    __SKJS_show(xInst, `VoidBox`);
  }
  if (y instanceof VoidBox) {
    __SKJS_show(y, `VoidBox`);
  }

  // Type predicate / assertion function on `void`
  const xPred = cb();
  if (isNumberPred(xPred)) {
    __SKJS_show(xPred, `number`);
  } else {
    __SKJS_show(xPred, `void`);
  }
  if (isNumberPred(u2)) {
    __SKJS_show(u2, `number`);
  } else {
    __SKJS_show(u2, `string | void`);
  }
  const xAssert = cb();
  assertNumberPred(xAssert);
  __SKJS_show(xAssert, `number`);
}

// Pinning test for #1228: `void !== void` must not treat `void` as a singleton
// constant and narrow to `never` (or drop `void` from `string | void`).
function testVoidNeqVoid(v1: void, v2: void, u: string | void): void {
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (v1 !== v2) {
    // Currently unsoundly narrows to `never` because `getSingleConstant()`
    // treats `void` as a singleton constant.
    __SKJS_show(v1, `never`);
  }
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  if (u !== v2) {
    // Currently unsoundly drops `void` and narrows to `string`.
    __SKJS_show(u, `string`);
  }
}
