// Tests for SKJS_Unsound: keeping unsound stdlib functions declared while
// deferring soundness rejection until call or assignment to a sound function type.

// --- Non-calling uses of unsound Object.* methods ---
// All of these succeed because rejection is deferred until call or assignment
// to a sound function type.

export const typeofAssign = typeof Object.assign;
export const typeofCreate = typeof Object.create;
export const typeofDefineProperty = typeof Object.defineProperty;
export const typeofFreeze = typeof Object.freeze;
export const typeofGetPrototypeOf = typeof Object.getPrototypeOf;
export const typeofSetPrototypeOf = typeof Object.setPrototypeOf;

// Storing references without calling them is allowed.
export function keepRefs(): boolean {
  const refCreate = Object.create;
  const refFreeze = Object.freeze;
  // @skjs-expect-warning This comparison is always true because 'typeof' always returns 'function' here
  return typeof refCreate === "function" && typeof refFreeze === "function";
}

// --- Direct calls to unsound Object.* methods ---
// Fail with SKJS2085 and a clear soundness reason.

export function callCreate(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.create sets a dynamic prototype chain whose inherited properties are not tracked statically
  return Object.create(null);
}

export function callDefineProperty(o: { a: number }): { a: number } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.defineProperty dynamically defines or redefines properties without updating static types
  return Object.defineProperty(o, "a", {});
}

export function callFreeze(o: { a: number }): { a: number } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.freeze freezes an object at runtime without revoking existing mutable references to it
  return Object.freeze(o);
}

export function callGetPrototypeOf(o: { a: number }): unknown {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.getPrototypeOf returns a dynamic prototype whose type cannot be checked statically
  return Object.getPrototypeOf(o);
}

export function callSetPrototypeOf(o: { a: number }): { a: number } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.setPrototypeOf mutates an object's prototype chain at runtime, invalidating existing static types
  return Object.setPrototypeOf(o, null);
}

// --- Indirect calls & sound-function-type laundering ---

export function callViaAlias(): object {
  const f = Object.create;
  // @skjs-expect-error This function is marked unsound in SKJS: Object.create sets a dynamic prototype chain whose inherited properties are not tracked statically
  return f(null);
}

export function callViaCall(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.create sets a dynamic prototype chain whose inherited properties are not tracked statically
  return Object.create.call(null, null);
}

export function callViaApply(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.create sets a dynamic prototype chain whose inherited properties are not tracked statically
  return Object.create.apply(null, [null]);
}

export function callViaBind(): object {
  const bound = Object.create.bind(null);
  // @skjs-expect-error This function is marked unsound in SKJS: Object.create sets a dynamic prototype chain whose inherited properties are not tracked statically
  return bound(null);
}

export function assignToSoundFnType(): (o: object | null) => object {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const f: (o: object | null) => object = Object.create;
  return f;
}

export function passAsCallback(items: ReadonlyArray<object>): Array<unknown> {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return items.map(Object.getPrototypeOf);
}

export function unionWithSoundFn(flag: boolean, x: { a: number }): unknown {
  const id = (v: unknown): unknown => v;
  const fn = flag ? Object.getPrototypeOf : id;
  // @skjs-expect-error This function is marked unsound in SKJS: Object.getPrototypeOf returns a dynamic prototype whose type cannot be checked statically
  return fn(x);
}

// --- Custom SKJS_Unsound declarations & overload sets ---

declare function overloadedHelper(x: string): number;
declare function overloadedHelper(
  x: unknown,
): SKJS_Unsound<number, "non-string overload is unsound">;

export function callSoundOverload(): number {
  return overloadedHelper("ok");
}

export function callUnsoundOverload(): number {
  // @skjs-expect-error This function is marked unsound in SKJS: non-string overload is unsound
  return overloadedHelper(42);
}

// Assigning an unsound function to a matching unsound function type is allowed
// (rejection is still deferred until a call site).
export function rewrapUnsound(o: object): unknown {
  const unsoundToUnsound: (x: unknown) => SKJS_Unsound<unknown, "re-wrapped"> =
    Object.getPrototypeOf;
  // @skjs-expect-error This function is marked unsound in SKJS: re-wrapped
  return unsoundToUnsound(o);
}

// Sound function is assignable to an unsound function type (less constrained).
export function widenSoundToUnsound(): string {
  const soundToUnsound: (x: number) => SKJS_Unsound<number, "unused"> = (
    x: number,
  ): number => x + 1;
  return typeof soundToUnsound;
}

// Unsound anonymous arrow function is rejected when called.
export function callUnsoundLambda(): number {
  const f = (x: number): SKJS_Unsound<number, "lambda is unsound"> => x;
  // @skjs-expect-error This function is marked unsound in SKJS: lambda is unsound
  return f(1);
}
