// Pinning test (#76): `await` and `TType::maybeAwaited` currently use the old
// `getSTypes` + `getAwaitedType` path instead of `Awaited<T>`'s sound
// clause-preserving `probeThenable` logic, causing:
// 1. Soundness hole: `await x` on `T extends { a: number }` keeps `{ a: number }`
//    even though a subtype of `T` can define `.then` and settle to anything.
// 2. Soundness hole: `await x` on `{ then(): void }` passes `{ then(): void }`
//    through unchanged instead of `unknown`.
// 3. Soundness hole: `await x` on optional `then?` drops the fulfillment arm.
// 4. False errors: `await` on `Promise<number> | UserId` or `Promise<number> | T`
//    (`T extends string`) strips brands / type parameters via `getSTypes`.
// 5. False error: `await x` on `T extends Promise<number>` drops `Awaited<T>`.
// 6. Bug: `return p` in `async` for `p: Promise<never>` yields `Promise<never>`
//    from `maybeAwaited` instead of `never`.

declare const brand: unique symbol;
type UserId = string & { readonly [brand]: "UserId" };

export async function awaitGenericObjectUnsound<T extends { a: number }>(
  x: T,
): Promise<number> {
  // Currently silently returns `T` (so `v.a` succeeds); should be opaque `Awaited<T>`.
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const v = await x;
  return v.a;
}

export async function awaitCallableZeroArgThen(x: {
  then(): void;
}): Promise<void> {
  // Currently silently passes `{ then(): void }` through; should be `unknown`.
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const v: { then(): void } = await x;
  void v;
}

export async function awaitOptionalThen(x: {
  then?: (cb: (v: number) => void) => void;
}): Promise<void> {
  // Currently drops the `number` fulfillment arm; should be `number | { then?: ... }`.
  // @skjs-expect-warning 'await' can only be applied to a Promise
  const v: { then?: (cb: (v: number) => void) => void } = await x;
  void v;
}

export async function awaitPromiseOrBrand(
  b: boolean,
  p: Promise<number>,
  id: UserId,
): Promise<void> {
  const x = b ? p : id;
  // Currently strips brand -> `number | string`; should preserve `number | UserId`.
  // @skjs-expect-warning 'await' can only be applied to a Promise
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: number | UserId = await x;
  void v;
}

export async function awaitPromiseOrGenericStr<T extends string>(
  b: boolean,
  p: Promise<number>,
  s: T,
): Promise<void> {
  const x = b ? p : s;
  // Currently strips `T` -> `number | string`; should preserve `number | T`.
  // @skjs-expect-warning 'await' can only be applied to a Promise
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: number | T = await x;
  void v;
}

export async function awaitGenericPromise<T extends Promise<number>>(
  x: T,
): Promise<void> {
  // Currently drops `Awaited<T>` -> plain `number`; should be `Awaited<T> & number`.
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const v: Awaited<T> = await x;
  void v;
}

export async function returnPromiseNever(p: Promise<never>): Promise<never> {
  // Currently `p.maybeAwaited` returns `Promise<never>` when `tys` is empty.
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return p;
}
