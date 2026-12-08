// Regression test (#76): `await` and `TType::maybeAwaited` must use the same
// sound clause-preserving `probeThenable` logic as `Awaited<T>`:
// 1. `await x` on `T extends { a: number }` stays opaque `Awaited<T>` (sound;
//    a subtype of `T` can carry `.then` and settle to an unrelated value).
// 2. `await x` on `{ then(): void }` yields `unknown` (not `{ then(): void }`).
// 3. `await x` on optional `then?` preserves both the fulfillment arm and the
//    pass-through object branch.
// 4. `await` on `Promise<number> | UserId` or `Promise<number> | T` (`T extends
//    string`) preserves brands and non-object type parameters.
// 5. `await x` on `T extends Promise<number>` yields `Awaited<T> & number`.
// 6. `return p` in `async` for `p: Promise<never>` flattens to `never`.

declare const brand: unique symbol;
type UserId = string & { readonly [brand]: "UserId" };

export async function awaitGenericObjectUnsound<T extends { a: number }>(
  x: T,
): Promise<number> {
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const v = await x;
  // @skjs-expect-error Cannot access a property on type 'Awaited<T>'
  return v.a;
}

export async function awaitCallableZeroArgThen(x: {
  then(): void;
}): Promise<void> {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { then(): void } = await x;
  void v;
}

export async function awaitOptionalThen(x: {
  then?: (cb: (v: number) => void) => void;
}): Promise<void> {
  // @skjs-expect-warning 'await' can only be applied to a Promise
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: { then?: (cb: (v: number) => void) => void } = await x;
  void v;
}

export async function awaitOptionalThenSound(x: {
  then?: (cb: (v: number) => void) => void;
}): Promise<void> {
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const v: number | { then?: (cb: (v: number) => void) => void } = await x;
  void v;
}

export async function awaitPromiseOrBrand(
  b: boolean,
  p: Promise<number>,
  id: UserId,
): Promise<void> {
  const x = b ? p : id;
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const v: number | UserId = await x;
  void v;
}

export async function awaitPromiseOrGenericStr<T extends string>(
  b: boolean,
  p: Promise<number>,
  s: T,
): Promise<void> {
  const x = b ? p : s;
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const v: number | T = await x;
  void v;
}

export async function awaitGenericPromise<T extends Promise<number>>(
  x: T,
): Promise<void> {
  const v: Awaited<T> = await x;
  const n: number = v;
  void n;
}

export async function returnPromiseNever(p: Promise<never>): Promise<never> {
  return p;
}
