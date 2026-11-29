// Tuple-rest parameter arity enforcement and diagnostics.
// Covers fixed-length readonly/mutable tuple rests, leading positional params,
// inferred empty tuple rests, tuple spreads, explicit generic tuple rests,
// generic tuple-constrained rest params, higher-order function types, and
// overloaded tuple-rest signatures.

declare function tupleRestRO(...args: readonly [string, number]): void;
declare function tupleRestMut(...args: [string, number]): void;
declare function leadingAndTupleRest(
  flag: boolean,
  ...args: readonly [string, number]
): void;
declare function makeEmptyTupleRestFn<T extends readonly unknown[]>(
  ...args: T
): (...args: T) => void;
declare function genericTupleRest<T extends readonly [string, number]>(
  ...args: T
): void;
declare const fnTypeTupleRest: (...args: readonly [string, number]) => void;

declare function overloadedTupleRest(...args: readonly [string]): string;
declare function overloadedTupleRest(
  ...args: readonly [string, number]
): number;

// ------------------------------------------------------------
// 1) Fixed-length readonly tuple rest
// ------------------------------------------------------------
function testReadonlyTupleRestZero(): void {
  // @skjs-expect-error Too many arguments for this call
  tupleRestRO();
}

function testReadonlyTupleRestOne(): void {
  // @skjs-expect-error Too many arguments for this call
  tupleRestRO("a");
}

function testReadonlyTupleRestExact(): void {
  tupleRestRO("a", 1);
}

function testReadonlyTupleRestExtra(): void {
  // FIXME: extra arguments past tuple-rest length are currently silently accepted
  tupleRestRO("a", 1, 2);
}

// ------------------------------------------------------------
// 2) Fixed-length mutable tuple rest
// ------------------------------------------------------------
function testMutableTupleRestZero(): void {
  // @skjs-expect-error Too many arguments for this call
  tupleRestMut();
}

function testMutableTupleRestOne(): void {
  // @skjs-expect-error Too many arguments for this call
  tupleRestMut("a");
}

function testMutableTupleRestExact(): void {
  tupleRestMut("a", 1);
}

function testMutableTupleRestExtra(): void {
  // FIXME: extra arguments past tuple-rest length are currently silently accepted
  tupleRestMut("a", 1, 2);
}

// ------------------------------------------------------------
// 3) Leading fixed params + tuple rest
// ------------------------------------------------------------
function testLeadingMissingFixed(): void {
  // Missing the leading fixed param also leaves the tuple-rest empty.
  // @ts-expect-error Too few arguments for this call
  // @skjs-expect-error Too many arguments for this call
  leadingAndTupleRest();
}

function testLeadingMissingAllTuple(): void {
  // @skjs-expect-error Too many arguments for this call
  leadingAndTupleRest(true);
}

function testLeadingMissingOneTuple(): void {
  // @skjs-expect-error Too many arguments for this call
  leadingAndTupleRest(true, "a");
}

function testLeadingExact(): void {
  leadingAndTupleRest(true, "a", 1);
}

function testLeadingExtra(): void {
  // FIXME: extra arguments past tuple-rest length are currently silently accepted
  leadingAndTupleRest(true, "a", 1, 2);
}

// ------------------------------------------------------------
// 4) Empty tuple rest (inferred readonly [] via generic rest)
// ------------------------------------------------------------
function testEmptyTupleRestExact(): void {
  const fn = makeEmptyTupleRestFn();
  fn();
}

function testEmptyTupleRestExtra(): void {
  const fn = makeEmptyTupleRestFn();
  // FIXME: extra argument into inferred readonly [] rest is currently silently accepted
  fn(1);
}

// ------------------------------------------------------------
// 5) Spread calls into tuple rest
// ------------------------------------------------------------
function testSpreadExactTuple(): void {
  const pair: readonly [string, number] = ["a", 1];
  tupleRestRO(...pair);
}

function testSpreadTooShortTuple(): void {
  const short: readonly [string] = ["a"];
  // @skjs-expect-error Too many arguments for this call
  tupleRestRO(...short);
}

function testSpreadTooLongTuple(): void {
  const long: readonly [string, number, boolean] = ["a", 1, true];
  // FIXME: spreading a longer tuple into a shorter tuple rest is currently silently accepted
  tupleRestRO(...long);
}

function testSpreadPlusExtraArg(): void {
  const pair: readonly [string, number] = ["a", 1];
  // FIXME: extra argument after exact-length tuple spread is currently silently accepted
  tupleRestRO(...pair, true);
}

function testSpreadUnknownLengthArray(): void {
  const arr: string[] = ["a"];
  // @skjs-expect-error A tuple rest parameter requires an exact number of arguments
  tupleRestRO(...arr);
}

// ------------------------------------------------------------
// 6) Generic tuple-constrained rest params
// ------------------------------------------------------------
function testGenericExplicitZero(): void {
  // @skjs-expect-error Too many arguments for this call
  genericTupleRest<readonly [string, number]>();
}

function testGenericExplicitOne(): void {
  // @skjs-expect-error Too many arguments for this call
  genericTupleRest<readonly [string, number]>("a");
}

function testGenericExplicitExact(): void {
  genericTupleRest<readonly [string, number]>("a", 1);
}

function testGenericExplicitExtra(): void {
  // FIXME: extra argument with explicit tuple type arg is currently silently accepted
  genericTupleRest<readonly [string, number]>("a", 1, 2);
}

function testGenericInferredExact(): void {
  genericTupleRest("a", 1);
}

function testGenericInferredTooFew(): void {
  // @skjs-expect-error The inferred rest arguments 'readonly [string]' do not satisfy the rest parameter's constraint
  genericTupleRest("a");
}

function testGenericInferredTooMany(): void {
  // @skjs-expect-error The inferred rest arguments 'readonly [string, number, number]' do not satisfy the rest parameter's constraint
  genericTupleRest("a", 1, 2);
}

function testGenericAbstractParamExact<T extends readonly [string, number]>(
  fn: (...args: T) => void,
  t: T,
): void {
  fn(...t);
}

function testGenericAbstractParamTooFew<T extends readonly [string, number]>(
  fn: (...args: T) => void,
): void {
  // @skjs-expect-error Too many arguments for this call
  fn("a");
}

function testGenericAbstractParamTooMany<T extends readonly [string, number]>(
  fn: (...args: T) => void,
): void {
  // FIXME: extra argument into abstract T extends readonly [string, number] rest is currently silently accepted
  fn("a", 1, 2);
}

// ------------------------------------------------------------
// 7) Higher-order function type with tuple rest
// ------------------------------------------------------------
function testFnTypeZero(): void {
  // @skjs-expect-error Too many arguments for this call
  fnTypeTupleRest();
}

function testFnTypeOne(): void {
  // @skjs-expect-error Too many arguments for this call
  fnTypeTupleRest("a");
}

function testFnTypeExact(): void {
  fnTypeTupleRest("a", 1);
}

function testFnTypeExtra(): void {
  // FIXME: extra arguments past tuple-rest length are currently silently accepted
  fnTypeTupleRest("a", 1, 2);
}

// ------------------------------------------------------------
// 8) Overloaded tuple-rest signatures
// ------------------------------------------------------------
function testOverloadOneArg(): void {
  const s: string = overloadedTupleRest("a");
}

function testOverloadTwoArgs(): void {
  // FIXME: first overload (...args: readonly [string]) currently accepts ("a", 1),
  // returning string instead of falling through to the second overload
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const n: number = overloadedTupleRest("a", 1);
}

function testOverloadThreeArgs(): void {
  // FIXME: extra arguments currently match the first overload instead of failing all overloads
  const r: string = overloadedTupleRest("a", 1, 2);
}
