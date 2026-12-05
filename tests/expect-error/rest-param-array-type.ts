// Tests for TS2370: "A rest parameter must be of an array type."
//
// Rejects non-array rest parameter types (primitives, objects, unknown,
// ArrayLike, Iterable, unconstrained/non-array-constrained generics, unions
// with non-array branches, non-array intersections, and non-array aliases)
// across function declarations, arrow functions, methods, constructors,
// function/object/interface types, overloads, and ambient declarations, while
// accepting all valid array, tuple, alias, union, intersection, and
// array-constrained generic rest parameter forms.

///////////////////////////////////////////////////////////////////////////////
// Invalid rest parameter types — primitives, literals, top/object/callable
///////////////////////////////////////////////////////////////////////////////

// @ts-expect-error A rest parameter must be of an array type.
function restNumber(..._x: number): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restString(..._x: string): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restBoolean(..._x: boolean): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restNull(..._x: null): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restUndefined(..._x: undefined): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restVoid(..._x: void): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restBigint(..._x: bigint): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restSymbol(..._x: symbol): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restNumLiteral(..._x: 42): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restStrLiteral(..._x: "hi"): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restUnknown(..._x: unknown): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restObject(..._x: object): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restRecord(..._x: { a: number }): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restEmptyObj(..._x: {}): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restFnType(..._x: () => void): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restArrayLike(..._x: ArrayLike<number>): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restIterable(..._x: Iterable<number>): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restRecordIndex(..._x: Record<number, string>): void {}

class PlainClass {
  x: number = 1;
}

// @ts-expect-error A rest parameter must be of an array type.
function restPlainClass(..._x: PlainClass): void {}

///////////////////////////////////////////////////////////////////////////////
// Invalid rest parameter types — generics, unions, intersections, aliases
///////////////////////////////////////////////////////////////////////////////

// @ts-expect-error A rest parameter must be of an array type.
function restUnconstrainedGeneric<T>(..._x: T): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restObjectConstrainedGeneric<T extends object>(..._x: T): void {}

function restArrayLikeConstrainedGeneric<T extends ArrayLike<number>>(
  // @ts-expect-error A rest parameter must be of an array type.
  ..._x: T
): void {}

function restTransitiveNonArrayGeneric<A extends object, B extends A>(
  // @ts-expect-error A rest parameter must be of an array type.
  ..._x: B
): void {}

function restMixedUnionConstrainedGeneric<T extends readonly string[] | number>(
  // @ts-expect-error A rest parameter must be of an array type.
  ..._x: T
): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restUnionWithNumber(..._x: string[] | number): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restTupleUnionUndefined(..._x: [string] | undefined): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restArrayUnionNull(..._x: string[] | null): void {}

function restUnionWithUnconstrainedGeneric<T>(
  // @ts-expect-error A rest parameter must be of an array type.
  ..._x: T | readonly string[]
): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restNonArrayIntersection(..._x: { a: number } & { b: string }): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restGenericNonArrayIntersection<T>(..._x: T & { a: number }): void {}

type NotAnArray = { a: number };
type GenNotAnArray<T> = { x: T };
type IdxNotAnArray = { readonly a: number }["a"];

// @ts-expect-error A rest parameter must be of an array type.
function restNonArrayAlias(..._x: NotAnArray): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restGenNonArrayAlias(..._x: GenNotAnArray<string>): void {}

// @ts-expect-error A rest parameter must be of an array type.
function restIdxNonArrayAlias(..._x: IdxNotAnArray): void {}

///////////////////////////////////////////////////////////////////////////////
// Invalid rest parameter types across all syntactic contexts
///////////////////////////////////////////////////////////////////////////////

// Arrow functions and object literal methods (one error per definition)
function arrowNonArrayContext(): void {
  // @ts-expect-error A rest parameter must be of an array type.
  const f = (..._x: string): void => {};
  void f;
}

function arrowGenericContext(): void {
  // @ts-expect-error A rest parameter must be of an array type.
  const f = <T>(..._x: T): void => {};
  void f;
}

function objMethodContext(): void {
  const obj = {
    // @ts-expect-error A rest parameter must be of an array type.
    m(..._x: boolean): void {},
  };
  void obj;
}

// Function parameter whose type is a function type with non-array rest
// @ts-expect-error A rest parameter must be of an array type.
function takesBadFn(_fn: (...x: { a: number }) => void): void {}

// Function type alias and generic function type alias
// @ts-expect-error A rest parameter must be of an array type.
type BadFnType = (...x: number) => void;

// @ts-expect-error A rest parameter must be of an array type.
type BadGenericFnType<T> = (...x: T) => void;

type Box = { a: number };

// Construct type, object type method/call/construct signatures
// @ts-expect-error A rest parameter must be of an array type.
type BadNewType = new (...x: number) => Box;

// @ts-expect-error A rest parameter must be of an array type.
type BadObjMethod = { m(...x: number): void };

// @ts-expect-error A rest parameter must be of an array type.
type BadObjCall = { (...x: number): void };

// @ts-expect-error A rest parameter must be of an array type.
type BadObjNew = { new (...x: number): Box };

// Interface method and construct signature
interface BadIfaceMethod {
  // @ts-expect-error A rest parameter must be of an array type.
  m(...x: string): void;
}

interface BadIfaceNew {
  // @ts-expect-error A rest parameter must be of an array type.
  new (...x: boolean): Box;
}

// Class constructor, instance method, static method, class-level generic
class BadCtor {
  // @ts-expect-error A rest parameter must be of an array type.
  constructor(..._x: number) {}
}

class BadMethod {
  // @ts-expect-error A rest parameter must be of an array type.
  m(..._x: string): void {}
}

class BadStaticMethod {
  // @ts-expect-error A rest parameter must be of an array type.
  static sm(..._x: boolean): void {}
}

class BadGenericClass<T> {
  // @ts-expect-error A rest parameter must be of an array type.
  m(..._x: T): void {}
}

// Function overload with non-array rest
// @ts-expect-error A rest parameter must be of an array type.
// @ts-expect-error Overload signature is not compatible with its implementation signature
function badOverload(...x: number): void;
function badOverload(...x: number[]): void;
function badOverload(..._x: number[]): void {}

// Ambient declarations
// @ts-expect-error A rest parameter must be of an array type.
declare function badDeclareFn(...x: number): void;

declare class BadDeclareClassMethod {
  // @ts-expect-error A rest parameter must be of an array type.
  m(...x: string): void;
}

declare class BadDeclareClassCtor {
  // @ts-expect-error A rest parameter must be of an array type.
  constructor(...x: number);
}

// Ambient `declare const` annotations are normalized at the declaration site.
// @ts-expect-error A rest parameter must be of an array type.
declare const badDeclareConst: (...x: number) => void;
function useBadDeclareConst(): void {
  const _f = badDeclareConst;
  void _f;
}

///////////////////////////////////////////////////////////////////////////////
// Valid rest parameter types — must continue to be accepted
///////////////////////////////////////////////////////////////////////////////

function validArray(..._x: number[]): void {}
function validArrayGeneric(..._x: Array<number>): void {}
function validReadonlyArray(..._x: readonly number[]): void {}
function validReadonlyArrayGeneric(..._x: ReadonlyArray<number>): void {}
function validTuple(..._x: [string, number]): void {}
function validReadonlyTuple(..._x: readonly [string, number]): void {}
function validEmptyReadonlyTuple(..._x: readonly []): void {}

type Nums = number[];
type Pair = readonly [string, number];
type GenArr<T> = T[];
type SelfArr = SelfArr[];
type IdxArr = { readonly a: readonly number[] }["a"];

function validAlias(..._x: Nums): void {}
function validTupleAlias(..._x: Pair): void {}
function validGenAlias(..._x: GenArr<string>): void {}
function validRecursiveAlias(..._x: SelfArr): void {}
function validIdxAlias(..._x: IdxArr): void {}

function validNever(..._x: never): void {}
function validEmptyIntersection(..._x: string & number): void {}

function validConstrainedUnknown<T extends readonly unknown[]>(
  ..._x: T
): void {}
function validConstrainedString<T extends readonly string[]>(..._x: T): void {}
function validConstrainedTuple<T extends readonly [string, number]>(
  ..._x: T
): void {}
function validConstrainedTupleUnion<
  T extends readonly [string] | readonly [number, boolean],
>(..._x: T): void {}
function validTransitiveConstrained<A extends readonly number[], B extends A>(
  ..._x: B
): void {}
function validConstrainedNever<T extends never>(..._x: T): void {}
function validConstrainedBranded<
  T extends readonly string[] & { readonly tag?: string },
>(..._x: T): void {}

function validTupleUnion(..._x: [string] | [number, boolean]): void {}
function validArrayUnion(..._x: string[] | number[]): void {}
function validArrayTupleUnion(..._x: string[] | [number]): void {}
function validGenericUnion<T extends readonly string[]>(
  ..._x: T | readonly [number]
): void {}
function validArrayUnionNever(..._x: string[] | never): void {}

function validArrayIntersection(
  ..._x: string[] & { readonly tag?: string }
): void {}
function validReadonlyArrayIntersection(
  ..._x: readonly string[] & { readonly tag?: string }
): void {}
function validTupleIntersection(
  ..._x: [string, number] & { readonly tag?: string }
): void {}
function validGenericArrayIntersection<T>(..._x: T & readonly string[]): void {}

interface MyROArr extends ReadonlyArray<number> {
  readonly tag?: string;
}
function validArraySubInterface(..._x: MyROArr): void {}

class SubArr extends Array<number> {}
function validArraySubclass(..._x: SubArr): void {}

// Valid rest parameters across other contexts
function validArrowAndObjMethod(): void {
  const f1 = (..._x: readonly string[]): void => {};
  const f2 = <T extends readonly unknown[]>(..._x: T): void => {};
  const obj = {
    m(..._x: [number, boolean]): void {},
  };
  void f1;
  void f2;
  void obj;
}

type ValidFnType = (...x: readonly number[]) => void;
type ValidGenericFnType<T extends readonly unknown[]> = (...x: T) => void;
type ValidNewType = new (...x: [string, number]) => Box;
type ValidObjType = {
  m(...x: string[]): void;
  (...x: readonly number[]): void;
  new (...x: readonly [string]): Box;
};
interface ValidIface {
  m(...x: readonly string[]): void;
  new (...x: readonly number[]): Box;
}
class ValidClass<T extends readonly unknown[]> {
  constructor(..._x: readonly number[]) {}
  m(..._x: T): void {}
  static sm(..._x: [string, number]): void {}
}
declare function validDeclareFn(...x: readonly number[]): void;
declare class ValidDeclareClass {
  constructor(...x: readonly number[]);
  m(...x: readonly string[]): void;
}
declare const validDeclareConst: (...x: readonly number[]) => void;

// Unannotated rest parameter continues to report TS7006
// @skjs-expect-error A parameter must have an explicit type annotation
function unannotatedRest(..._x): void {}
