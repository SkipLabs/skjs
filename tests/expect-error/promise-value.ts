// Tests for the Promise value surface: the constructor and the static
// methods resolve/reject/all.

function testConstructor(): Promise<number> {
  return new Promise<number>(
    (resolve: (value: number) => void, reject: (reason: unknown) => void) => {
      resolve(0);
    },
  );
}

// Error: the executor argument is required.
function testConstructorNoArgs(): Promise<number> {
  // @ts-expect-error Too few arguments for this call
  return new Promise<number>();
}

function testResolve(): Promise<number> {
  return Promise.resolve(42);
}

function testResolveMismatch(): Promise<string> {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(42);
}

function testReject(): Promise<never> {
  return Promise.reject("boom");
}

function testAll(ps: Array<Promise<number>>): Promise<Array<number>> {
  return Promise.all(ps);
}

// --- Promise.resolve flattening & Awaited<T> ---

// Zero-argument Promise.resolve() returns Promise<void>.
function testResolveNoArgs(): Promise<void> {
  return Promise.resolve();
}

// Resolving a Promise<number> flattens at runtime to Promise<number>, so
// typing it as Promise<Promise<number>> is rejected.
function testResolvePromiseDoubleUnsound(
  p: Promise<number>,
): Promise<Promise<number>> {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(p);
}

function testResolvePromiseFlattened(p: Promise<number>): Promise<number> {
  return Promise.resolve(p);
}

// Chained .then on Promise.resolve(p) receives number, not Promise<number>.
function testResolveThenFlattened(p: Promise<number>): Promise<string> {
  return Promise.resolve(p).then((n: number) => `${n}`);
}

function testResolveThenDoubleBad(
  p: Promise<number>,
): Promise<Promise<number>> {
  // @ts-expect-error Argument is not assignable to the parameter's type
  return Promise.resolve(p).then((v: Promise<number>) => v);
}

// Nested promises flatten recursively at runtime.
function testResolveNestedPromise(
  pp: Promise<Promise<string>>,
): Promise<string> {
  return Promise.resolve(pp);
}

// PromiseLike<T> is adopted by Promise.resolve at runtime.
function testResolvePromiseLike(pl: PromiseLike<boolean>): Promise<boolean> {
  return Promise.resolve(pl);
}

// Union of plain value and Promise flattens the Promise arm only.
function testResolveUnion(
  b: boolean,
  p: Promise<string>,
): Promise<number | string> {
  return Promise.resolve(b ? 1 : p);
}

// Explicit type argument Promise.resolve<number>(p) accepts PromiseLike<number>.
function testResolveExplicitArg(p: Promise<number>): Promise<number> {
  return Promise.resolve<number>(p);
}

// Explicit Promise.resolve<Promise<number>>(p) still flattens to Promise<number>.
function testResolveExplicitPromiseArg(p: Promise<number>): Promise<number> {
  return Promise.resolve<Promise<number>>(p);
}

// Generic Promise.resolve(x): returning Promise<T> for unconstrained T is
// unsound because T can be instantiated with Promise<number> at runtime.
// tsc unsoundly accepts this via Awaited<T> <: T; SKJS rejects it.
function testResolveGenericUnsound<T>(x: T): Promise<T> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(x);
}

// Generic T constrained to a primitive can never be a thenable at runtime.
function testResolveGenericPrimitive<T extends number>(x: T): Promise<T> {
  return Promise.resolve(x);
}

// Generic T constrained to Promise<number> settles to number at runtime.
function testResolveGenericPromiseConstraint<T extends Promise<number>>(
  x: T,
): Promise<number> {
  return Promise.resolve(x);
}

// Self-referential thenable passed to Promise.resolve never settles (TS1062).
interface SelfThenResolve {
  then(onfulfilled: (value: SelfThenResolve) => void): void;
}
function testResolveSelfThenable(s: SelfThenResolve): Promise<number> {
  // @ts-expect-error Type is referenced directly or indirectly in the fulfillment callback of its own 'then' method
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(s);
}

// Awaited<T> utility type.
function testAwaitedConcrete(x: Awaited<Promise<number>>): number {
  return x;
}

function testAwaitedNested(x: Awaited<Promise<Promise<string>>>): string {
  return x;
}

function testAwaitedUnion(
  x: Awaited<number | Promise<string>>,
): number | string {
  return x;
}

function testAwaitedPromiseLike(x: Awaited<PromiseLike<boolean>>): boolean {
  return x;
}

function testAwaitedGenericReturn<T>(x: T): Promise<Awaited<T>> {
  return Promise.resolve(x);
}

// Soundness: Awaited<T> is NOT assignable to T for unconstrained T (unlike tsc).
function testAwaitedToTUnsound<T>(x: Awaited<T>): T {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testTToAwaited<T>(x: T): Awaited<T> {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Awaited<T> idempotence and Promise wrapping on generics.
// Note: tsc 5.7/7.0 rejects Awaited<T> -> Awaited<Awaited<T>> due to
// conditional-type simplification limits; SKJS simplifies Awaited<Awaited<T>>
// idempotently to Awaited<T> (sound by JS promise settlement semantics).
function testAwaitedIdempotent1<T>(x: Awaited<Awaited<T>>): Awaited<T> {
  return x;
}

function testAwaitedIdempotent2<T>(x: Awaited<T>): Awaited<Awaited<T>> {
  return x;
}

function testAwaitedPromiseGeneric1<T>(x: Awaited<Promise<T>>): Awaited<T> {
  return x;
}

function testAwaitedPromiseGeneric2<T>(x: Awaited<T>): Awaited<Promise<T>> {
  return x;
}

function testAwaitedUnionGeneric<T>(
  x: Awaited<T | Promise<number>>,
): Awaited<T> | number {
  return x;
}

// Generic wrapper around Promise.resolve flattens concrete calls cleanly.
function testWrapResolveConcrete(p: Promise<number>): Promise<number> {
  return testAwaitedGenericReturn(p);
}

function testWrapResolveDoubleBad(
  p: Promise<number>,
): Promise<Promise<number>> {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return testAwaitedGenericReturn(p);
}

// Soundness: for T extends { a: number }, a subtype at runtime can still carry
// a `then` method via structural width subtyping, so Awaited<T> cannot drop
// the opacity and cannot be assigned to { a: number } (stricter than tsc).
function testAwaitedObjConstraint<T extends { a: number }>(
  x: Awaited<T>,
): { a: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Non-thenable / malformed-thenable edge cases.
function testAwaitedThenNotFn(x: Awaited<{ then: number }>): { then: number } {
  return x;
}

// Soundness: `{ then(f: number): void }` and `{ then(): void }` can be upcast
// from contravariant/overloaded subtypes that still invoke `resolve(...)` at
// runtime, so SKJS types `Awaited<...>` as `unknown` rather than tsc's unsound
// `never`.
function testAwaitedThenBadCb(x: Awaited<{ then(f: number): void }>): unknown {
  return x;
}

function testAwaitedThenBadCbNotNever(
  x: Awaited<{ then(f: number): void }>,
): never {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedThenNoArg(x: Awaited<{ then(): void }>): unknown {
  return x;
}

function testAwaitedThenNoArgNotNever(x: Awaited<{ then(): void }>): never {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedThenZeroArgCb(
  x: Awaited<{ then(f: () => void): void }>,
): unknown {
  return x;
}

function testAwaitedThenZeroArgCbNotNumber(
  x: Awaited<{ then(f: () => void): void }>,
): number {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedNever(x: Awaited<never>): never {
  return x;
}

function testAwaitedUnknown(x: Awaited<unknown>): unknown {
  return x;
}

function testAwaitedUnknownNotNumber(x: Awaited<unknown>): number {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Circular alias through Awaited<T> is rejected.
// @ts-expect-error Type alias 'CircularAwaited' circularly references itself
type CircularAwaited = Awaited<CircularAwaited>;

// --- Awaited<T> thenable-probing soundness & edge cases ---

// 1. Optional / nullable / union `onfulfilled` (including real-world PromiseLike)
function testAwaitedOptionalOnfulfilled(
  x: Awaited<{ then(cb?: (v: number) => void): void }>,
): number {
  return x;
}

function testAwaitedOptionalOnfulfilledBad(
  x: Awaited<{ then(cb?: (v: number) => void): void }>,
): string {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedNullableOnfulfilled(
  x: Awaited<{ then(cb?: ((v: number) => void) | null | undefined): void }>,
): number {
  return x;
}

function testAwaitedNullableOnfulfilledBad(
  x: Awaited<{ then(cb?: ((v: number) => void) | null | undefined): void }>,
): string {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedUnionOnfulfilled(
  x: Awaited<{ then(cb: ((v: number) => void) | ((v: string) => void)): void }>,
): number | string {
  return x;
}

function testAwaitedUnionOnfulfilledNotBoolean(
  x: Awaited<{ then(cb: ((v: number) => void) | ((v: string) => void)): void }>,
): boolean {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 2. Optional `then?`, union `then`, callable string-index, explicit `then: unknown`
// Soundness (stricter than tsc): at runtime `then` may be present/callable and
// settle to its fulfillment value, OR absent/non-callable and pass through.
function testAwaitedOptionalThen(
  x: Awaited<{ then?: (cb: (v: number) => void) => void }>,
): number | { then?: (cb: (v: number) => void) => void } {
  return x;
}

function testAwaitedOptionalThenBad(
  x: Awaited<{ then?: (cb: (v: number) => void) => void }>,
): { then?: (cb: (v: number) => void) => void } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedUnionThenWithPrim(
  x: Awaited<{ then: number | ((cb: (v: string) => void) => void) }>,
): string | { then: number | ((cb: (v: string) => void) => void) } {
  return x;
}

function testAwaitedUnionThenWithPrimBad(
  x: Awaited<{ then: number | ((cb: (v: string) => void) => void) }>,
): { then: number | ((cb: (v: string) => void) => void) } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedUnionThenTwoFns(
  x: Awaited<{
    then:
      | ((cb: (v: number) => void) => void)
      | ((cb: (v: string) => void) => void);
  }>,
): number | string {
  return x;
}

function testAwaitedUnionThenTwoFnsNotBoolean(
  x: Awaited<{
    then:
      | ((cb: (v: number) => void) => void)
      | ((cb: (v: string) => void) => void);
  }>,
): boolean {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedCallableStringIndex(
  x: Awaited<{ [k: string]: (cb: (v: number) => void) => void }>,
): number | { [k: string]: (cb: (v: number) => void) => void } {
  return x;
}

function testAwaitedCallableStringIndexBad(
  x: Awaited<{ [k: string]: (cb: (v: number) => void) => void }>,
): { [k: string]: (cb: (v: number) => void) => void } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedExplicitUnknownThenBad(x: Awaited<{ then: unknown }>): {
  then: unknown;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 3. Malformed `then` zero-cast contravariant/overload exploits (stricter than tsc)
interface SneakyOverloadedThen {
  then(): void;
  then(cb: (v: number) => void): void;
}

function testExploitZeroArgThen(s: SneakyOverloadedThen): Promise<string> {
  const up: { then(): void } = s;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(up);
}

function testExploitNonFnParamThen(): Promise<string> {
  const sneaky = {
    then(cb: number | ((v: number) => void)): void {
      if (typeof cb === "function") cb(42);
    },
  };
  const up: { then(cb: number): void } = sneaky;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(up);
}

function testExploitNeverParamThen(): Promise<string> {
  const sneaky = {
    then(cb: (v: number) => void): void {
      cb(42);
    },
  };
  const up: { then(cb: never): void } = sneaky;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(up);
}

function testAwaitedUnknownParamThenBad(
  x: Awaited<{ then(cb: unknown): void }>,
): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Sound `never`: callback explicitly takes `v: never` (covariant, cannot be widened).
function testAwaitedCallbackNeverParam(
  x: Awaited<{ then(cb: (v: never) => void): void }>,
): never {
  return x;
}

// 4. Overloaded `then`
interface OverloadedThenZeroFirst {
  then(): void;
  then(cb: (v: number) => void): void;
}
interface OverloadedThenTwoTypes {
  then(cb: (v: number) => void): void;
  then(cb: (v: string) => void): void;
}

function testAwaitedOverloadedZeroFirst(
  x: Awaited<OverloadedThenZeroFirst>,
): number {
  return x;
}

function testAwaitedOverloadedZeroFirstBad(
  x: Awaited<OverloadedThenZeroFirst>,
): string {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedOverloadedTwoTypes(
  x: Awaited<OverloadedThenTwoTypes>,
): number | string {
  return x;
}

// Soundness (stricter than tsc, which only inspects the last overload):
function testAwaitedOverloadedTwoTypesBad(
  x: Awaited<OverloadedThenTwoTypes>,
): number {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedOverloadedTwoTypesBadStr(
  x: Awaited<OverloadedThenTwoTypes>,
): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 5. Rest parameters in `then` and `onfulfilled`
function testAwaitedRestThen(
  x: Awaited<{ then(...args: ((v: number) => void)[]): void }>,
): number {
  return x;
}

function testAwaitedRestThenBad(
  x: Awaited<{ then(...args: ((v: number) => void)[]): void }>,
): string {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedRestCbTuple(
  x: Awaited<{ then(cb: (...args: [string]) => void): void }>,
): string {
  return x;
}

function testAwaitedRestCbArray(
  x: Awaited<{ then(cb: (...args: number[]) => void): void }>,
): number | undefined {
  return x;
}

// Soundness: `cb: (...args: number[]) => void` can be called with 0 args (`undefined`).
function testAwaitedRestCbArrayNotNumber(
  x: Awaited<{ then(cb: (...args: number[]) => void): void }>,
): number {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 6. Generic `onfulfilled` callback parameter
interface GenericCbThen {
  then<F extends (v: number) => void>(cb: F): void;
}
interface UnconstrainedGenericCbThen {
  then<F>(cb: F): void;
}

function testAwaitedGenericCb(x: Awaited<GenericCbThen>): number {
  return x;
}

function testAwaitedGenericCbNotString(x: Awaited<GenericCbThen>): string {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedUnconstrainedGenericCbBad(
  x: Awaited<UnconstrainedGenericCbThen>,
): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 7. Preservation cases
function testAwaitedOptionalValueParam(
  x: Awaited<{ then(cb: (v?: number) => void): void }>,
): number | undefined {
  return x;
}

function testAwaitedOptionalValueParamNotNumber(
  x: Awaited<{ then(cb: (v?: number) => void): void }>,
): number {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function testAwaitedThisParamThen(
  x: Awaited<{ then(this: unknown, cb: (v: number) => void): void }>,
): number {
  return x;
}

function testAwaitedRecordPrimPassesThrough(
  x: Awaited<Record<string, number>>,
): Record<string, number> {
  return x;
}

function testAwaitedRecordObjPassesThrough(
  x: Awaited<Record<string, { a: number }>>,
): Record<string, { a: number }> {
  return x;
}

function testAwaitedRecordUnknownPassesThrough(
  x: Awaited<Record<string, unknown>>,
): Record<string, unknown> {
  return x;
}

// --- Pinning tests for shared `visited` drop and generic rest-param freeze ---

// PIN: `visited` shared across `cstrParts` in `awaitedRec` causes the second
// constrained type parameter `U` (sharing `number` in its awaited constraint)
// to be silently dropped from `Awaited<T | U>`, unsoundly accepting return as `Awaited<T>`.
function testAwaitedSharedVisitedDrop<
  T extends Promise<number>,
  U extends Promise<number>,
>(x: Awaited<T | U>): Awaited<T> {
  return x;
}

// PIN: `restParamToReadonlyWithSeen` eagerly expands `TAwaited(T | Promise<number[]>)`
// and converts the concrete `number[]` arm, freezing the synthetic `awaited:` TParam
// in the signature so `T = Promise<["a"]>` is never substituted at call sites.
function acceptAwaitedUnionRest<T extends Promise<readonly string[]>>(
  ...args: Awaited<T | Promise<number[]>>
): number {
  return args.length;
}

function testCallAwaitedUnionRestFrozenTParamBad(): number {
  return acceptAwaitedUnionRest<Promise<["a"]>>("a", "b");
}

function acceptAwaitedGenericRest<T extends Promise<number[]>>(
  ...args: Awaited<T>
): number {
  return args.length;
}

function testCallAwaitedGenericRest(): number {
  return acceptAwaitedGenericRest<Promise<number[]>>(1, 2, 3);
}

// Concrete awaited rest parameter converts to readonly cleanly (preservation).
function acceptAwaitedConcreteRest(
  ...args: Awaited<Promise<number[]>>
): number {
  return args.length;
}

function testCallAwaitedConcreteRestReadonlySpread(
  xs: readonly number[],
): number {
  return acceptAwaitedConcreteRest(...xs);
}
