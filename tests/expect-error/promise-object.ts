// Tests for the Promise<T> surface: method access, subtyping variance,
// await, `in`, `keyof`, type-argument arity, and async return-type
// validation.

function testThen(p: Promise<number>): Promise<string> {
  return p.then((n: number) => n.toString());
}

// A callback returning Promise<U> also produces Promise<U> (then flattens).
function testThenChained(p: Promise<number>): Promise<string> {
  return p.then((n: number) => p.then((m: number) => m.toString()));
}

function testCatch(p: Promise<number>): Promise<number> {
  return p.catch((reason: unknown) => 0);
}

function testFinally(p: Promise<number>): Promise<number> {
  return p.finally(() => {});
}

// Promise is covariant in its payload.
function testCovariantNever(p: Promise<never>): Promise<number> {
  return p;
}

function testCovariantWiden(p: Promise<number>): Promise<number | string> {
  return p;
}

function testCovariantBad(p: Promise<number | string>): Promise<number> {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return p;
}

// await unwraps one level of Promise.
async function testAwait(p: Promise<number>): Promise<number> {
  return await p;
}

async function testAwaitUnion(
  b: boolean,
  p1: Promise<number>,
  p2: Promise<string>,
): Promise<number | string> {
  const p = b ? p1 : p2;
  return await p;
}

// `await` on a union that is only partly a promise: a non-fatal error, and
// checking continues with the thenable branches unwrapped and the
// non-thenable parts passed through, exactly as the runtime behaves (and as
// tsc types the result — tsc just reports nothing).
async function testAwaitPartialPromise(
  b: boolean,
  p: Promise<number>,
  n: number,
): Promise<number> {
  const x = b ? p : n;
  // @skjs-expect-warning 'await' can only be applied to a Promise
  return await x;
}

async function testAwaitPartialPromiseMismatch(
  b: boolean,
  p: Promise<number>,
  s: string,
): Promise<string> {
  const x = b ? p : s;
  // The continuation type is number | string, so the return mismatch is
  // also reported.
  // @skjs-expect-warning 'await' can only be applied to a Promise
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return await x;
}

async function testAwaitPartialThenableObject(
  b: boolean,
  p: Promise<number>,
  o: { a: number },
): Promise<number> {
  const x = b ? p : o;
  // The continuation type is number | { a: number }, like tsc's.
  // @skjs-expect-warning 'await' can only be applied to a Promise
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return await x;
}

// Promise<number> is structurally a PromiseLike<number>.
function testPromiseIsPromiseLike(p: Promise<number>): PromiseLike<number> {
  return p;
}

// `await` unwraps any structurally well-shaped thenable, like tsc and like
// JavaScript (the runtime calls `then` on whatever it gets).
async function testAwaitThenable(t: PromiseLike<number>): Promise<number> {
  return await t;
}

// Awaiting a non-thenable passes it through, with a lint warning in SKJS.
async function testAwaitNumber(n: number): Promise<number> {
  // @skjs-expect-warning 'await' can only be applied to a Promise
  return await n;
}

async function testAwaitPlainObject(o: { a: number }): Promise<number> {
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const r = await o;
  return r.a;
}

// Awaiting a plain object preserves its identity and mutable field contract.
async function testAwaitAliasContract(x: {
  value: number | null;
}): Promise<number> {
  if (x.value === null) return 0;
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const alias = await x;
  x.value = null;
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return alias.value;
}

// A scalar read is a snapshot, so a later object write cannot invalidate it.
async function testAwaitScalarSnapshot(x: {
  value: number | null;
}): Promise<number> {
  if (x.value === null) return 0;
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const value = await x.value;
  x.value = null;
  return value;
}

// `await` flattens nested thenables recursively, like tsc's Awaited<T>, and
// async return statements compare awaited types (the annotation's nested
// promise layers flatten the same way), so both functions are accepted.
async function testAwaitNested(
  p: Promise<Promise<number>>,
): Promise<Promise<number>> {
  return await p;
}

async function testAwaitNestedFlat(
  p: Promise<Promise<number>>,
): Promise<number> {
  return await p;
}

async function testAwaitThenableNested(
  t: PromiseLike<Promise<number>>,
): Promise<number> {
  return await t;
}

// Self-referential thenables never settle, so they are rejected with
// TS1062 like tsc: at async declarations, async returns, async arrow
// bodies, and await expressions (direct or behind a promise).
interface SelfThen {
  then(onfulfilled: (value: SelfThen) => void): SelfThen;
}

// @ts-expect-error Type is referenced directly or indirectly in the fulfillment callback of its own 'then' method
async function testAwaitSelfThenable(s: SelfThen): Promise<SelfThen> {
  // @ts-expect-error Type is referenced directly or indirectly in the fulfillment callback of its own 'then' method
  return await s;
}

// @ts-expect-error Type is referenced directly or indirectly in the fulfillment callback of its own 'then' method
async function testAsyncReturnSelfThenable(s: SelfThen): Promise<SelfThen> {
  // @ts-expect-error Type is referenced directly or indirectly in the fulfillment callback of its own 'then' method
  return s;
}

async function testAwaitIndirectSelfThenable(
  p: Promise<SelfThen>,
): Promise<number> {
  // @ts-expect-error Type is referenced directly or indirectly in the fulfillment callback of its own 'then' method
  const x = await p;
  return 0;
}

function testArrowSelfThenable(s: SelfThen): () => Promise<SelfThen> {
  // @ts-expect-error Type is referenced directly or indirectly in the fulfillment callback of its own 'then' method
  return async () => s;
}

// Returning a promise from an async function settles to its payload, in all
// three shapes.
async function testAsyncReturnPromise(p: Promise<number>): Promise<number> {
  return p;
}

function testArrowReturnPromise(p: Promise<number>): () => Promise<number> {
  return async () => p;
}

function testBlockArrowReturnPromise(
  p: Promise<number>,
): () => Promise<number> {
  return async () => {
    return p;
  };
}

// `then` is a required field of every Promise, so the check is always true
// (tsc does not report this).
function testIn(p: Promise<number>): boolean {
  // @skjs-expect-warning This condition is always true
  return "then" in p;
}

function testKeyof(k: "then" | "catch" | "finally"): keyof Promise<number> {
  return k;
}

// Error: Promise takes exactly one type argument.
// @ts-expect-error Expected 1 type arguments, but got 2
function testArityTwo(p: Promise<number, string>): void {}

// @ts-expect-error Expected 1 type arguments, but got 0
function testArityZero(p: Promise): void {}

// Error: an async function's return type must be the global Promise type,
// even for structurally well-shaped thenables.
// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetNumber(): number {
  return 0;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetUnion(): Promise<number> | undefined {
  return 0;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetThenable(): PromiseLike<number> {
  // The body is still checked against the annotation; no error here because
  // `return 0` wraps to Promise<'0'>, which is assignable to
  // PromiseLike<number> (unlike testAsyncRetNumber's annotation above).
  return 0;
}

// Async functions returning Promise<void> need no return statement.
async function testAsyncVoid(): Promise<void> {}

// @ts-expect-error Not all code paths return a value, and the return type does not include 'undefined'
async function testAsyncMissingReturn(): Promise<number> {}

// --- Async return type global Promise<T> identity checks (TS1064) ---

type MyPromiseAlias<T> = Promise<T>;
type NestedPromiseAlias<T> = MyPromiseAlias<T>;
type MaybeNumPromise = Promise<number> | null;
type EmptyLitAlias = {};
type BothTypes<A, B> = A & B;
interface EmptyIface {}
interface SubPromise<T> extends Promise<T> {}
type PromiseHolder = { readonly p: Promise<number> };

// Valid global Promise<T> spellings through aliases, indexed access, identity
// unions/intersections, and NonNullable / `& {}`.
async function testAsyncRetAlias(): MyPromiseAlias<number> {
  return 1;
}

async function testAsyncRetNestedAlias(): NestedPromiseAlias<number> {
  return 1;
}

async function testAsyncRetIndexed(): PromiseHolder["p"] {
  return 1;
}

async function testAsyncRetOrNever(): Promise<number> | never {
  return 1;
}

async function testAsyncRetAndUnknown(): Promise<number> & unknown {
  return 1;
}

async function testAsyncRetAndSame(): Promise<number> & Promise<number> {
  return 1;
}

async function testAsyncRetOrSame(): Promise<1> | Promise<1> {
  return 1;
}

async function testAsyncRetNonNullable(): NonNullable<
  Promise<number> | null | undefined
> {
  return 1;
}

async function testAsyncRetNonNullableAlias(): NonNullable<MyPromiseAlias<number> | null> {
  return 1;
}

async function testAsyncRetNonNullableMaybeAlias(): NonNullable<MaybeNumPromise> {
  return 1;
}

async function testAsyncRetNonNullableGeneric<T>(
  x: T,
): NonNullable<Promise<T> | undefined> {
  return x;
}

async function testAsyncRetInterEmpty(): Promise<number> & {} {
  return 1;
}

async function testAsyncRetInterEmptyRev(): {} & Promise<number> {
  return 1;
}

async function testAsyncRetInterEmptyAlias(): Promise<number> & EmptyLitAlias {
  return 1;
}

async function testAsyncRetBothEmpty(): BothTypes<Promise<number>, {}> {
  return 1;
}

// Non-global Promise return types must be rejected with TS1064.
// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetSubPromise(): SubPromise<number> {
  return 1;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetUnionPromises(): Promise<number> | Promise<string> {
  return 1;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetUnionAlias():
  | Promise<number>
  | MyPromiseAlias<number> {
  return 1;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetInterAlias(): Promise<number> &
  MyPromiseAlias<number> {
  return 1;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetInterTag(): Promise<number> & {
  readonly tag?: 1;
} {
  return 1;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetInterEmptyIface(): Promise<number> & EmptyIface {
  return 1;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetNever(): never {
  throw new Error("never");
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetNonNullableTParam<
  T extends Promise<number> | null,
>(): NonNullable<T> {
  throw new Error("stub");
}

// Type parameters (even bounded by Promise<T>) and intersections with type
// parameters are not the global Promise<T> type.
// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetTParam<T extends Promise<number>>(): T {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return 1;
}

// @ts-expect-error The return type of an async function must be the global Promise<T> type
async function testAsyncRetInterTParam<T>(): Promise<number> & T {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return 1;
}

class AsyncMethodReturnChecks {
  async okAlias(): MyPromiseAlias<number> {
    return 1;
  }

  // @ts-expect-error The return type of an async function must be the global Promise<T> type
  async badTParam<T extends Promise<number>>(): T {
    // @ts-expect-error Type of returned value is not assignable to the function's return type
    return 1;
  }
}

function testAsyncObjectMethodChecks(): void {
  const obj = {
    async okAlias(): MyPromiseAlias<number> {
      return 1;
    },
    // @ts-expect-error The return type of an async function must be the global Promise<T> type
    async badTParam<T extends Promise<number>>(): T {
      // @ts-expect-error Type of returned value is not assignable to the function's return type
      return 1;
    },
  };
}

// Annotated async arrow functions must also satisfy TS1064.
function testAsyncArrowReturnValid(): void {
  const ok1 = async (): Promise<number> => 1;
  const ok2 = async (): Promise<number> => {
    return 1;
  };
  const ok3 = async (): NonNullable<Promise<number> | null> => 1;
}

function testAsyncArrowReturnPromiseLikeExpr(): void {
  // @ts-expect-error The return type of an async function must be the global Promise<T> type
  const bad = async (): PromiseLike<number> => 1;
}

function testAsyncArrowReturnPromiseLikeBlock(): void {
  // @ts-expect-error The return type of an async function must be the global Promise<T> type
  const bad = async (): PromiseLike<number> => {
    return 1;
  };
}

function testAsyncArrowReturnInterTagBlock(): void {
  // @ts-expect-error The return type of an async function must be the global Promise<T> type
  const bad = async (): Promise<number> & { readonly tag: 1 } => {
    return 1;
  };
}

function testAsyncArrowReturnNumberBlock(): void {
  // @ts-expect-error The return type of an async function must be the global Promise<T> type
  const bad = async (): number => {
    return 1;
  };
}

function testAsyncArrowReturnUnionBlock(): void {
  // @ts-expect-error The return type of an async function must be the global Promise<T> type
  const bad = async (): Promise<number> | Promise<string> => {
    return 1;
  };
}
