// Tests that rest parameters are implicitly readonly.
// ...x: T[] is treated as ...x: readonly T[] (ReadonlyArray<T>).

///////////////////////////////////////////////////////////////////////////////
// Rest param is ReadonlyArray, not Array
///////////////////////////////////////////////////////////////////////////////

function acceptsRO(...nums: number[]): ReadonlyArray<number> {
  return nums;
}

function rejectsArray(...nums: number[]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = nums;
}

///////////////////////////////////////////////////////////////////////////////
// Element read works, mutation does not
///////////////////////////////////////////////////////////////////////////////

function readElement(...items: string[]): string | undefined {
  return items[0];
}

function noMutation(...items: string[]): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  items.push("x");
}

///////////////////////////////////////////////////////////////////////////////
// Explicit readonly T[] annotation still works
///////////////////////////////////////////////////////////////////////////////

function explicitReadonly(...x: readonly number[]): ReadonlyArray<number> {
  return x;
}

///////////////////////////////////////////////////////////////////////////////
// Function type annotations: rest params in function types are also readonly
///////////////////////////////////////////////////////////////////////////////

type RestFn = (...args: number[]) => void;

function takesRestFn(f: RestFn): void {
  f(1, 2, 3);
}

///////////////////////////////////////////////////////////////////////////////
// Subtyping: function with rest is assignable to compatible type
///////////////////////////////////////////////////////////////////////////////

function implRest(_a: number, ..._rest: string[]): void {}
function testSubtyping(): void {
  const f: (a: number, ...rest: string[]) => void = implRest;
}

///////////////////////////////////////////////////////////////////////////////
// Tuple rest params
// Tuple rest parameters are converted to readonly tuples inside the body,
// rejecting both index mutation and assignment to mutable Array/tuple types.
///////////////////////////////////////////////////////////////////////////////

function tupleMutation(...args: [string, number]): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  args[0] = "x";
}

// Tuple rest is already not assignable to mutable Array
function tupleToArray(...args: [string, number]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<string | number> = args;
}

///////////////////////////////////////////////////////////////////////////////
// Generic rest type variable is readonly inside the body
///////////////////////////////////////////////////////////////////////////////

function genericRestMutation<T extends ReadonlyArray<number>>(
  ...args: T
): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = args;
}

///////////////////////////////////////////////////////////////////////////////
// Type alias: rest param with type alias for array is also readonly
///////////////////////////////////////////////////////////////////////////////

type Numbers = number[];

function aliasRest(...nums: Numbers): ReadonlyArray<number> {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  nums.push(42);
  return nums;
}

function aliasRestRead(...nums: Numbers): ReadonlyArray<number> {
  return nums;
}

function aliasRestRejectsArray(...nums: Numbers): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = nums;
}

// Non-alias version correctly rejects the same assignment.
function nonAliasRestRejectsArray(...nums: number[]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = nums;
}

///////////////////////////////////////////////////////////////////////////////
// Shared type parameter: T used for both rest param and mutable sink.
// Without readonly rest, the sink could mutate the rest array unsoundly.
///////////////////////////////////////////////////////////////////////////////

function passThroughToSink<T>(
  sink: (items: Array<T>) => void,
  ...items: T[]
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  sink(items);
}

function passThroughToSinkRO<T>(
  sink: (items: ReadonlyArray<T>) => void,
  ...items: T[]
): void {
  sink(items);
}

function assignRestToMutable<T>(target: Array<T>, ...source: T[]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const copy: Array<T> = source;
}

function assignRestToReadonly<T>(
  target: ReadonlyArray<T>,
  ...source: T[]
): void {
  const copy: ReadonlyArray<T> = source;
}

///////////////////////////////////////////////////////////////////////////////
// Full-array type parameter with mutable constraint:
// <T extends SomeType[]>(...rest: T) is rejected because mutable Array
// constraints are unsound for rest parameters.
///////////////////////////////////////////////////////////////////////////////

// @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
function fullMutableConstraint<T extends string[]>(...args: T): void {
  // If this were allowed, T = string[] means args is mutable,
  // and a mutator could .push() on the rest array.
  const mutRef: T = args;
}

function fullMutableWithSink<T extends string[]>(
  mutator: (arr: T) => void,
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {
  // If this were allowed, mutator could mutate the rest array.
  mutator(args);
}

// @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
function fullMutableReturn<T extends number[]>(...args: T): T {
  // If this were allowed, caller gets a mutable handle to the rest array.
  return args;
}

///////////////////////////////////////////////////////////////////////////////
// Full-array type parameter with readonly constraint:
// <T extends readonly SomeType[]>(...rest: T) is allowed, but args has type T
// which could still be a mutable subtype — needs Readonly<T>.
///////////////////////////////////////////////////////////////////////////////

// FIXME: args has type T which could be a mutable array type.
// Ideally args should be Readonly<T>, but Readonly<> isn't supported yet.
function fullReadonlyConstraint<T extends readonly string[]>(...args: T): void {
  // T could be string[] (mutable subtype of readonly string[]).
  // Currently args has type T, so this passes even though it shouldn't.
  const mutRef: T = args;
}

// FIXME: same soundness hole with a sink
function fullReadonlyWithSink<T extends readonly string[]>(
  mutator: (arr: T) => void,
  ...args: T
): void {
  // This passes because args: T and mutator expects T.
  // If T = string[], mutator could call .push() on the rest array.
  mutator(args);
}

///////////////////////////////////////////////////////////////////////////////
// Additional tuple, alias, union, intersection, arrow, method, and constructor
// rest-parameter cases
///////////////////////////////////////////////////////////////////////////////

type Pair = [string, number];
type NestedNumbers = Numbers;
type NestedPair = Pair;
type GenericItems<T> = T[];
type GenericPair<A, B> = [A, B];
type ArrayOrTuple = number[] | [string, number];
type TupleUnion = [string, number] | [boolean];
type TaggedNumbers = number[] & { readonly tag?: string };
type TaggedPair = [string, number] & { readonly tag?: string };

// Tuple rest: reads and readonly tuple assignment work; mutation & mutable
// tuple escape are rejected.
function tupleRestRead(...args: [string, number]): readonly [string, number] {
  const _s: string = args[0];
  const _n: number = args[1];
  return args;
}

function tupleRestRejectsMutableTuple(...args: [string, number]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const mut: [string, number] = args;
}

// Tuple alias rest
function tupleAliasMutation(...args: Pair): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  args[0] = "y";
}

function tupleAliasEscape(...args: Pair): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const mut: [string, number] = args;
}

function tupleAliasRead(...args: Pair): readonly [string, number] {
  return args;
}

// Nested alias rest (alias to alias)
function nestedAliasMutation(...nums: NestedNumbers): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  nums.push(1);
}

function nestedAliasEscape(...nums: NestedNumbers): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: number[] = nums;
}

function nestedTupleAliasMutation(...pair: NestedPair): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  pair[1] = 99;
}

// Generic type aliases
function genericAliasRest<T>(...items: GenericItems<T>): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<T> = items;
}

function genericTupleAliasRest<A, B>(...pair: GenericPair<A, B>): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const mut: [A, B] = pair;
}

// Union rest params containing mutable arrays / tuples
function unionArrayOrTupleMutation(...args: ArrayOrTuple): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const mut: number[] | [string, number] = args;
}

function unionTupleMutation(...args: TupleUnion): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const mut: [string, number] | [boolean] = args;
}

// Intersection rest params containing mutable arrays / tuples
function interArrayMutation(...args: TaggedNumbers): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  args.push(1);
}

function interTupleMutation(...args: TaggedPair): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  args[0] = "z";
}

// Arrow functions
function testArrowRestParams(): void {
  const arrowTupleMutation = (...args: [string, number]): void => {
    // @skjs-expect-error Type is not assignable to the assignment target's type
    args[0] = "x";
  };

  const arrowAliasMutation = (...nums: Numbers): void => {
    // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
    nums.push(1);
  };

  arrowTupleMutation("a", 1);
  arrowAliasMutation(1, 2);
}

// Generic rest parameter with mutable tuple or nested alias constraint
function genericMutableTupleConstraint<T extends [string, number]>(
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {
  args[0] = "x";
}

function genericNestedAliasConstraint<T extends NestedNumbers>(
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {
  args.push(1);
}

// Class methods and constructors
class RestParamClass {
  constructor(...args: [string, number]) {
    // @skjs-expect-error Type is not assignable to the assignment target's type
    args[0] = "x";
  }

  methodTuple(...args: [string, number]): void {
    // @skjs-expect-error Type is not assignable to the assignment target's type
    args[1] = 2;
  }

  methodAlias(...nums: Numbers): void {
    // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
    nums.push(1);
  }
}

// Callers and function-type subtyping with tuple & alias rest params
function testTupleAndAliasCallers(): void {
  const _r1 = tupleRestRead("a", 1);
  const tup: [string, number] = ["a", 1];
  const roTup: readonly [string, number] = ["a", 1];
  const _r2 = tupleRestRead(...tup);
  const _r3 = tupleRestRead(...roTup);
  const _r4 = tupleAliasRead("a", 1);
  const _r5 = tupleAliasRead(...tup);
  const _r6 = tupleAliasRead(...roTup);

  const arr: number[] = [1, 2];
  const roArr: readonly number[] = [1, 2];
  const _r7 = aliasRestRead(1, 2);
  const _r8 = aliasRestRead(...arr);
  const _r9 = aliasRestRead(...roArr);

  const _fn1: (...args: [string, number]) => readonly [string, number] =
    tupleRestRead;
  const _fn2: (a: string, b: number) => readonly [string, number] =
    tupleRestRead;
  const _fn3: (...args: Pair) => void = (_a: string, _b: number): void => {};
  const _fn4: (
    ...args: readonly [string, number]
  ) => readonly [string, number] = tupleRestRead;
  const _fn5: (...args: [string, number]) => void = (
    ..._args: readonly [string, number]
  ): void => {};
  const _fn6: (...nums: Numbers) => void = (
    ..._nums: readonly number[]
  ): void => {};
  const _fn7: (...args: [string, number]) => void = (
    ..._args: [string, number]
  ): void => {};

  const c = new RestParamClass("a", 1);
  c.methodTuple("a", 1);
  c.methodAlias(1, 2);
}
