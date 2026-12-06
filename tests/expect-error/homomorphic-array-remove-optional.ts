///////////////////////////////////////////////////////////////////////////////
// Pinning tests for `-?` on homomorphic array mapped types:
//   1. Unconstrained abstract element type `E` in `MyRequired<E[]>` is a
//      soundness hole (even in `tsc --strict --exactOptionalPropertyTypes`):
//      `removeConstantFromExpanded` leaves `Clause(vars={E}, stypes=None)`
//      unchanged as `E`, while concrete instantiations like
//      `E = number | undefined` strip `undefined` to `number[]`, letting
//      generic code push or return `undefined` into a `number[]`.
//   2. Eagerly expanding `mappedElem` via `context.expand` destroys `TSInst`
//      identity for tuples/arrays/classes, so `Mutable<Step1[number]>` on
//      `Step1 = MyRequired<(readonly [number, string] | undefined)[]>` degrades
//      into a raw structural object instead of `[number, string]`.
///////////////////////////////////////////////////////////////////////////////

type MyRequired<T> = { [P in keyof T]-?: T[P] };
type Mutable<T> = { -readonly [P in keyof T]: T[P] };

// 1a. Soundness hole: unconstrained `E` lets `undefined` be pushed into `number[]`.
//     Currently unsoundly accepted with no errors.
function pushUnconstrained<E>(x: E, xs: MyRequired<E[]>): void {
  xs.push(x);
}

function callPushUnconstrained(): void {
  const nums: number[] = [1, 2];
  pushUnconstrained<number | undefined>(undefined, nums);
}

// 1b. Soundness hole: unconstrained `E` lets `[undefined]` be returned as `number[]`.
//     Currently unsoundly accepted with no errors.
function makeUnconstrained<E>(x: E): MyRequired<E[]> {
  return [x];
}

function callMakeUnconstrained(): number[] {
  return makeUnconstrained<number | undefined>(undefined);
}

// 2. Valid constrained element types remain accepted and sound.
function pushConstrainedNoUndef<E extends number>(
  x: E,
  xs: MyRequired<E[]>,
): void {
  xs.push(x);
}

function readConstrainedWithUndef<E extends number | undefined>(
  xs: MyRequired<E[]>,
): number | undefined {
  return xs[0];
}

function rejectPushConstrainedWithUndef<E extends number | undefined>(
  x: E,
  xs: MyRequired<E[]>,
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  xs.push(x);
}

// 3. Generic alias wrapping `MyRequired<E[]>` defers during type-definition
//    validation and specializes cleanly on concrete instantiations.
type ReqArr<E> = MyRequired<E[]>;

function concreteReqArr(): ReqArr<number | undefined> {
  return [1, 2];
}

function concreteReqArrRejectsUndefined(): ReqArr<number | undefined> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return [undefined];
}

// 4. Concrete `unknown[]` stays `unknown[]` (matching tsc, no type param).
function unknownReqArr(): MyRequired<unknown[]> {
  return [1, undefined, "a"];
}

// 5. Tuple `TSInst` preservation across `-?` on `(readonly [number, string] | undefined)[]`:
//    Currently `context.expand` flattens `readonly [number, string]` into a raw
//    structural object, so `Mutable<Step1[number]>` fails to preserve `[number, string]`.
type Step1 = MyRequired<(readonly [number, string] | undefined)[]>;
type Step2 = Mutable<Step1[number]>;

function tuplePreservedAcrossRequired(x: Step2): [number, string] {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 6. Type alias to `(readonly [number, string] | undefined)` expands the alias
//    and strips `undefined` while preserving tuple `TSInst` identity.
type MaybePair = readonly [number, string] | undefined;
type AliasStep1 = MyRequired<MaybePair[]>;
type AliasStep2 = Mutable<AliasStep1[number]>;

function aliasedTuplePreserved(x: AliasStep2): [number, string] {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 7. `Awaited` inside `MyRequired<...[]>` still unwraps thenables and strips `undefined`.
type AwaitedNumArr = MyRequired<Awaited<Promise<number | undefined>>[]>;

function awaitedNumArrWorks(): AwaitedNumArr {
  return [1, 2];
}

function awaitedNumArrRejectsUndefined(): AwaitedNumArr {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return [undefined];
}
