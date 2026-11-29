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

// --- Pinning tests for Promise.resolve flattening & Awaited<T> ---

// Zero-argument Promise.resolve() returns Promise<void> in TypeScript.
function testResolveNoArgs(): Promise<void> {
  // @skjs-expect-error Too few arguments for this call
  return Promise.resolve();
}

// Resolving a Promise<number> flattens at runtime to Promise<number>;
// currently SKJS types Promise.resolve(p) as Promise<Promise<number>>
// (unsound — no JS value can inhabit Promise<Promise<number>>).
function testResolvePromiseDoubleUnsound(
  p: Promise<number>,
): Promise<Promise<number>> {
  return Promise.resolve(p);
}

function testResolvePromiseFlattened(p: Promise<number>): Promise<number> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(p);
}

// Nested promises flatten recursively at runtime.
function testResolveNestedPromise(
  pp: Promise<Promise<string>>,
): Promise<string> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(pp);
}

// PromiseLike<T> is adopted by Promise.resolve at runtime.
function testResolvePromiseLike(pl: PromiseLike<boolean>): Promise<boolean> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(pl);
}

// Union of plain value and Promise flattens the Promise arm only.
function testResolveUnion(
  b: boolean,
  p: Promise<string>,
): Promise<number | string> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(b ? 1 : p);
}

// Explicit type argument Promise.resolve<number>(p) accepts PromiseLike<number>.
function testResolveExplicitArg(p: Promise<number>): Promise<number> {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return Promise.resolve<number>(p);
}

// Explicit Promise.resolve<Promise<number>>(p) still flattens to Promise<number>.
function testResolveExplicitPromiseArg(p: Promise<number>): Promise<number> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve<Promise<number>>(p);
}

// Generic Promise.resolve(x): returning Promise<T> for unconstrained T is
// unsound because T can be instantiated with Promise<number> at runtime.
function testResolveGenericUnsound<T>(x: T): Promise<T> {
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
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(x);
}

// Self-referential thenable passed to Promise.resolve never settles (cycle).
interface SelfThenResolve {
  then(onfulfilled: (value: SelfThenResolve) => void): void;
}
function testResolveSelfThenable(s: SelfThenResolve): Promise<number> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Promise.resolve(s);
}

// Awaited<T> utility type (not yet declared in SKJS stubs).
// @skjs-expect-error Cannot find type 'Awaited'
function testAwaitedConcrete(x: Awaited<Promise<number>>): number {
  return x;
}

// @skjs-expect-error Cannot find type 'Awaited'
function testAwaitedNested(x: Awaited<Promise<Promise<string>>>): string {
  return x;
}

function testAwaitedUnion(
  // @skjs-expect-error Cannot find type 'Awaited'
  x: Awaited<number | Promise<string>>,
): number | string {
  return x;
}

// @skjs-expect-error Cannot find type 'Awaited'
function testAwaitedPromiseLike(x: Awaited<PromiseLike<boolean>>): boolean {
  return x;
}

// @skjs-expect-error Cannot find type 'Awaited'
function testAwaitedGenericReturn<T>(x: T): Promise<Awaited<T>> {
  return Promise.resolve(x);
}

// @skjs-expect-error Cannot find type 'Awaited'
function testAwaitedToTUnsound<T>(x: Awaited<T>): T {
  return x;
}

// @skjs-expect-error Cannot find type 'Awaited'
function testTToAwaited<T>(x: T): Awaited<T> {
  return x;
}
