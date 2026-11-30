// Tests for SKJS_Unsound: keeping unsound stdlib functions declared while
// deferring soundness rejection until call or assignment to a sound function type.

// --- Non-calling uses of unsound Object.* methods ---
// Currently omitted from Object in index.d.ts, so even referencing or
// typeof-checking them fails with TS2339 (Property '...' does not exist).

// @skjs-expect-error Property 'assign' does not exist on this type
export const typeofAssign = typeof Object.assign;

// @skjs-expect-error Property 'create' does not exist on this type
export const typeofCreate = typeof Object.create;

// @skjs-expect-error Property 'defineProperty' does not exist on this type
export const typeofDefineProperty = typeof Object.defineProperty;

// @skjs-expect-error Property 'freeze' does not exist on this type
export const typeofFreeze = typeof Object.freeze;

// @skjs-expect-error Property 'getPrototypeOf' does not exist on this type
export const typeofGetPrototypeOf = typeof Object.getPrototypeOf;

// @skjs-expect-error Property 'setPrototypeOf' does not exist on this type
export const typeofSetPrototypeOf = typeof Object.setPrototypeOf;

// Storing a reference without calling it should be allowed once marked with SKJS_Unsound.
// @skjs-expect-error Property 'create' does not exist on this type
export const refCreate = Object.create;

// @skjs-expect-error Property 'freeze' does not exist on this type
export const refFreeze = Object.freeze;

// --- Direct calls to unsound Object.* methods ---
// Currently fail with TS2339; should fail with SKJS2085 and a clear soundness reason.

export function callCreate(): object {
  // @skjs-expect-error Property 'create' does not exist on this type
  return Object.create(null);
}

export function callDefineProperty(o: { a: number }): { a: number } {
  // @skjs-expect-error Property 'defineProperty' does not exist on this type
  return Object.defineProperty(o, "a", {});
}

export function callFreeze(o: { a: number }): { a: number } {
  // @skjs-expect-error Property 'freeze' does not exist on this type
  return Object.freeze(o);
}

export function callGetPrototypeOf(o: { a: number }): unknown {
  // @skjs-expect-error Property 'getPrototypeOf' does not exist on this type
  return Object.getPrototypeOf(o);
}

export function callSetPrototypeOf(o: { a: number }): { a: number } {
  // @skjs-expect-error Property 'setPrototypeOf' does not exist on this type
  return Object.setPrototypeOf(o, null);
}

// --- Indirect calls & sound-function-type laundering ---

export function callViaAlias(): object {
  // @skjs-expect-error Property 'create' does not exist on this type
  const f = Object.create;
  return f(null);
}

export function callViaCall(): object {
  // @skjs-expect-error Property 'create' does not exist on this type
  return Object.create.call(null, null);
}

export function callViaApply(): object {
  // @skjs-expect-error Property 'create' does not exist on this type
  return Object.create.apply(null, [null]);
}

export function callViaBind(): object {
  // @skjs-expect-error Property 'create' does not exist on this type
  const bound = Object.create.bind(null);
  return bound(null);
}

export function assignToSoundFnType(): (o: object | null) => object {
  // @skjs-expect-error Property 'create' does not exist on this type
  const f: (o: object | null) => object = Object.create;
  return f;
}

export function passAsCallback(items: ReadonlyArray<object>): Array<unknown> {
  // @skjs-expect-error Property 'getPrototypeOf' does not exist on this type
  return items.map(Object.getPrototypeOf);
}

export function unionWithSoundFn(flag: boolean, x: { a: number }): unknown {
  // @skjs-expect-error Property 'getPrototypeOf' does not exist on this type
  const fn = flag ? Object.getPrototypeOf : (v: unknown): unknown => v;
  return fn(x);
}
