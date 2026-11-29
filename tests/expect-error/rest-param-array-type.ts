// Pinning tests for TS2370: "A rest parameter must be of an array type."
//
// Currently SKJS silently accepts non-array rest parameter types (primitives,
// objects, unknown, ArrayLike, Iterable, unconstrained/non-array-constrained
// generics, unions with non-array branches, non-array intersections, and
// non-array aliases) across function declarations, arrow functions, methods,
// constructors, function/object/interface types, and ambient declarations.
//
// Each invalid case below pins the current (unsound) behavior and will be
// flipped to expect TS2370 in the follow-up fix commit.

///////////////////////////////////////////////////////////////////////////////
// Invalid rest parameter types — primitives, literals, top/object/callable
///////////////////////////////////////////////////////////////////////////////

// FIXME(TS2370): should reject non-array rest parameter
function restNumber(..._x: number): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restString(..._x: string): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restBoolean(..._x: boolean): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restNull(..._x: null): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restUndefined(..._x: undefined): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restVoid(..._x: void): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restBigint(..._x: bigint): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restSymbol(..._x: symbol): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restNumLiteral(..._x: 42): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restStrLiteral(..._x: "hi"): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restUnknown(..._x: unknown): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restObject(..._x: object): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restRecord(..._x: { a: number }): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restEmptyObj(..._x: {}): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restFnType(..._x: () => void): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restArrayLike(..._x: ArrayLike<number>): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restIterable(..._x: Iterable<number>): void {}

// FIXME(TS2370): should reject non-array rest parameter
function restRecordIndex(..._x: Record<number, string>): void {}

class PlainClass {
  x: number = 1;
}

// FIXME(TS2370): should reject non-array rest parameter
function restPlainClass(..._x: PlainClass): void {}

///////////////////////////////////////////////////////////////////////////////
// Invalid rest parameter types — generics, unions, intersections, aliases
///////////////////////////////////////////////////////////////////////////////

// FIXME(TS2370): should reject unconstrained generic rest parameter
function restUnconstrainedGeneric<T>(..._x: T): void {}

// FIXME(TS2370): should reject non-array-constrained generic rest parameter
function restObjectConstrainedGeneric<T extends object>(..._x: T): void {}

// FIXME(TS2370): should reject ArrayLike-constrained generic rest parameter
function restArrayLikeConstrainedGeneric<T extends ArrayLike<number>>(
  ..._x: T
): void {}

// FIXME(TS2370): should reject transitively non-array-constrained generic
function restTransitiveNonArrayGeneric<A extends object, B extends A>(
  ..._x: B
): void {}

// FIXME(TS2370): should reject generic constrained to union with non-array arm
function restMixedUnionConstrainedGeneric<T extends readonly string[] | number>(
  ..._x: T
): void {}

// FIXME(TS2370): should reject union containing a non-array arm
function restUnionWithNumber(..._x: string[] | number): void {}

// FIXME(TS2370): should reject union of tuple with undefined
function restTupleUnionUndefined(..._x: [string] | undefined): void {}

// FIXME(TS2370): should reject union of array with null
function restArrayUnionNull(..._x: string[] | null): void {}

// FIXME(TS2370): should reject union with unconstrained type parameter
function restUnionWithUnconstrainedGeneric<T>(
  ..._x: T | readonly string[]
): void {}

// FIXME(TS2370): should reject intersection with no array constituent
function restNonArrayIntersection(..._x: { a: number } & { b: string }): void {}

// FIXME(TS2370): should reject generic intersected only with non-array
function restGenericNonArrayIntersection<T>(..._x: T & { a: number }): void {}

type NotAnArray = { a: number };
type GenNotAnArray<T> = { x: T };
type IdxNotAnArray = { readonly a: number }["a"];

// FIXME(TS2370): should reject alias resolving to non-array
function restNonArrayAlias(..._x: NotAnArray): void {}

// FIXME(TS2370): should reject generic alias resolving to non-array
function restGenNonArrayAlias(..._x: GenNotAnArray<string>): void {}

// FIXME(TS2370): should reject indexed access resolving to non-array
function restIdxNonArrayAlias(..._x: IdxNotAnArray): void {}

///////////////////////////////////////////////////////////////////////////////
// Invalid rest parameter types across all syntactic contexts
///////////////////////////////////////////////////////////////////////////////

// Arrow functions and object literal methods
function arrowAndObjMethodContexts(): void {
  // FIXME(TS2370): should reject non-array rest parameter in arrow function
  const f1 = (..._x: string): void => {};
  // FIXME(TS2370): should reject unconstrained generic rest in arrow function
  const f2 = <T>(..._x: T): void => {};
  const obj = {
    // FIXME(TS2370): should reject non-array rest in object literal method
    m(..._x: boolean): void {},
  };
  void f1;
  void f2;
  void obj;
}

// Function parameter whose type is a function type with non-array rest
// FIXME(TS2370): should reject non-array rest in function type annotation
function takesBadFn(_fn: (...x: { a: number }) => void): void {}

// Function type alias and generic function type alias
// FIXME(TS2370): should reject non-array rest in function type alias
type BadFnType = (...x: number) => void;

// FIXME(TS2370): should reject unconstrained generic rest in function type alias
type BadGenericFnType<T> = (...x: T) => void;

type Box = { a: number };

// Construct type, object type method/call/construct signatures
// FIXME(TS2370): should reject non-array rest in construct type
type BadNewType = new (...x: number) => Box;

// FIXME(TS2370): should reject non-array rest in object type method
type BadObjMethod = { m(...x: number): void };

// FIXME(TS2370): should reject non-array rest in object type call signature
type BadObjCall = { (...x: number): void };

// FIXME(TS2370): should reject non-array rest in object type construct signature
type BadObjNew = { new (...x: number): Box };

// Interface method and construct signature
interface BadIfaceMethod {
  // FIXME(TS2370): should reject non-array rest in interface method
  m(...x: string): void;
}

interface BadIfaceNew {
  // FIXME(TS2370): should reject non-array rest in interface construct signature
  new (...x: boolean): Box;
}

// Class constructor, instance method, static method, class-level generic, abstract method
class BadCtor {
  // FIXME(TS2370): should reject non-array rest in class constructor
  constructor(..._x: number) {}
}

class BadMethod {
  // FIXME(TS2370): should reject non-array rest in class method
  m(..._x: string): void {}
}

class BadStaticMethod {
  // FIXME(TS2370): should reject non-array rest in static class method
  static sm(..._x: boolean): void {}
}

class BadGenericClass<T> {
  // FIXME(TS2370): should reject class type param without array constraint
  m(..._x: T): void {}
}

// Function overload with non-array rest
// FIXME(TS2370): should reject non-array rest in overload signature
function badOverload(...x: number): void;
function badOverload(...x: number[]): void;
function badOverload(..._x: number[]): void {}

// Ambient declarations
// FIXME(TS2370): should reject non-array rest in declare function
declare function badDeclareFn(...x: number): void;

declare class BadDeclareClassMethod {
  // FIXME(TS2370): should reject non-array rest in declare class method
  m(...x: string): void;
}

declare class BadDeclareClassCtor {
  // FIXME(TS2370): should reject non-array rest in declare class constructor
  constructor(...x: number);
}

// FIXME(TS2370): should reject non-array rest in declare const function type
declare const badDeclareConst: (...x: number) => void;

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
