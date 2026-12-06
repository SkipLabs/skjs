// Pinning tests for primitive-shape narrowing follow-ups and edge-case
// coverage (#982 follow-up).

type HasReadonlyLength = { readonly length: number };
type HasToFixed = { toFixed(d?: number): string };
type HasToString = { toString(): string };
type SymbolOnly = { valueOf(): symbol };

// 1. Sole-primitive `typeof !== prim` exclusion:
// Currently `typeof x !== "string"` on `HasReadonlyLength` (which only admits
// `string`) does not narrow `x` to a non-primitive object.

function solePrimTypeofLengthToObject(x: HasReadonlyLength): object | null {
  if (typeof x === "string") {
    return null;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function solePrimTypeofLengthIn(x: HasReadonlyLength): boolean {
  if (typeof x === "string") {
    return false;
  }
  // @skjs-expect-error The right-hand side of an 'in' expression must be an object
  return "other" in x;
}

function solePrimTypeofLengthTruthy(x: HasReadonlyLength): void {
  if (typeof x === "string") {
    return;
  }
  // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
  if (x) {
  } else {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = x;
  }
}

function solePrimTypeofToFixedToObject(x: HasToFixed): object | null {
  if (typeof x === "number") {
    return null;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function solePrimGenericLengthToObject<T>(x: {
  readonly length: T;
}): object | null {
  if (typeof x === "string") {
    return null;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Preservation: shapes admitting OTHER primitives must NOT become `object`!
function multiPrimTypeofToStringStillNotObject(x: HasToString): object | null {
  if (typeof x === "string") {
    return null;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function emptyTypeofStillNotObject(x: {}): object | null {
  if (typeof x === "string") {
    return null;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function wrongPrimExcludedLengthStillNotObject(
  x: HasReadonlyLength,
): object | null {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof x === "number") {
    return null;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 2. `instanceof` with an ambient class: `instanceof` without custom
// `[Symbol.hasInstance]` is always false for primitives, so the true branch is
// provably non-primitive (both for nominal `.ts` `declare class` and `.d.ts`
// classes without `classIds`).
declare class AmbientHasLength {
  readonly length: number;
}

function instanceofAmbientToObject(x: HasReadonlyLength): object | null {
  if (x instanceof AmbientHasLength) {
    return x;
  }
  return null;
}

function instanceofAmbientIn(x: HasReadonlyLength): boolean {
  if (x instanceof AmbientHasLength) {
    return "other" in x;
  }
  return false;
}

// 3. Additional edge-case coverage (soundness & precision):

// Symbol-only shape: admits `symbol` (so rejects `object` and `in`), yet
// symbols are always truthy (falsy branch is `never`).
function symbolOnlyNotObject(x: SymbolOnly): object {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function symbolOnlyNotIn(x: SymbolOnly): boolean {
  // @skjs-expect-error The right-hand side of an 'in' expression must be an object
  return "other" in x;
}

function symbolOnlyIfElseIsNever(x: SymbolOnly): void {
  // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
  if (x) {
  } else {
    const n: never = x;
  }
}

// Interfaces: readonly data interface accepts primitives, whereas method
// interface carries `ImplicitClass(Iface)` and soundly rejects method
// extraction / boxing mismatch.
interface HasReadonlyLengthIface {
  readonly length: number;
}
interface HasToUpperCaseIface {
  toUpperCase(): string;
}

function strInIface(): HasReadonlyLengthIface {
  return "hello";
}

function strInMethodIface(): HasToUpperCaseIface {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "hello";
}

// `ArrayLike<T>` interactions:
function strInArrayLike(): ArrayLike<string | undefined> {
  return "hello";
}

function strInNumArrayLike(): ArrayLike<number> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "hello";
}

function genericArrayLikeNotObject<T>(x: ArrayLike<T>): object {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Branded primitives: inhabit compatible method shapes, never expose phantom
// brand fields, and preserve brands through intersection.
type UserId = string & { readonly __brand: "UserId" };

function brandedInhabitsMethodShape(uid: UserId): { toUpperCase(): string } {
  return uid;
}

function brandedDoesNotExposePhantom(uid: UserId): {
  readonly __brand: "UserId";
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return uid;
}

function brandedIntersectionPreservesBrand(
  uid: UserId & { toUpperCase(): string },
): UserId {
  return uid;
}

// `for...in` on `HasReadonlyLength` is runtime-safe in JS (enumerates string indices).
function forInOnHasLength(x: HasReadonlyLength): string {
  let last = "";
  for (const k in x) {
    last = k;
  }
  return last;
}

// Generic call inference with primitive-inhabited constraints:
function getLen<T extends { readonly length: number }>(x: T): number {
  return x.length;
}
function callFixed<T extends { toFixed(d?: number): string }>(x: T): string {
  return x.toFixed(2);
}
function indexStr<T extends { readonly [k: number]: string | undefined }>(
  x: T,
): string | undefined {
  return x[0];
}

function testGenericCallInference(): void {
  const _n: number = getLen("hello");
  const _s: string = callFixed(42);
  const _c: string | undefined = indexStr("hello");
  const _use = [_n, _s, _c];
}
