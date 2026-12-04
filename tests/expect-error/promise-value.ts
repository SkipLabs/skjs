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

// Non-thenable / malformed-thenable edge cases matching tsc's Awaited<T>.
function testAwaitedThenNotFn(x: Awaited<{ then: number }>): { then: number } {
  return x;
}

function testAwaitedThenBadCb(x: Awaited<{ then(f: number): void }>): never {
  return x;
}

function testAwaitedThenNoArg(x: Awaited<{ then(): void }>): never {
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
