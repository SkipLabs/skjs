// Edge-case soundness tests for SKJS_Fresh, SKJS_AssignSource, SKJS_AssignMerge,
// and fresh-target Object.assign overloads (#1226).

// 1. Open spread target `{ ...open }` must NOT be laundered into `Closed<...>`,
// and `{ ...dict }` must NOT drop `dict`'s string index signature.
export function openSpreadTargetNotClosed(open: {
  a: number;
}): Closed<{ a: number; b: number }> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign({ ...open }, { b: 2 });
}

export function openSpreadTargetWorksAsOpen(open: { a: number }): {
  a: number;
  b: number;
} {
  return Object.assign({ ...open }, { b: 2 });
}

export function indexedSpreadTargetPreservesIndex(dict: {
  [k: string]: number;
}): Closed<{ b: string }> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign({ ...dict }, { b: "hi" });
}

// 2. Fresh object literals with literal `__proto__` mutate the target's prototype
// chain, which may define non-writable properties or throwing setters for keys
// written by Object.assign via [[Set]].
export function freshTargetWithLiteralProtoRejected(proto: object): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign({ __proto__: proto }, { a: 1 });
}

// 3. Prototype methods on a closed class source are non-enumerable
// (`mayBeOmittedByCopy`), so Object.assign does NOT copy them onto the target;
// copied methods also preserve their `this` carrier requirement.
class Greeter {
  name: string = "world";
  greet(): string {
    return this.name;
  }
}

export function classOwnFieldSurvives(g: Closed<Greeter>): string {
  const merged = Object.assign({}, g);
  return merged.name;
}

export function classPrototypeMethodNotRequired(g: Closed<Greeter>): string {
  const merged = Object.assign({}, g);
  // @skjs-expect-error This expression is not callable
  return merged.greet();
}

export function classPrototypeMethodKeepsThisRequirement(
  g: Closed<Greeter>,
): string {
  const merged = Object.assign({}, g);
  if (merged.greet !== undefined) {
    // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
    return merged.greet();
  }
  return merged.name;
}

// 4. Unioning functions with incompatible SKJS_Fresh kinds ("object" vs "function")
// must produce an unsatisfiable freshness constraint rather than dropping one kind.
declare function takeFreshObj(x: SKJS_Fresh<object, "object">): void;
declare function takeFreshFn(x: SKJS_Fresh<object, "function">): void;

export function unionIncompatibleFreshKindsRejected(flag: boolean): void {
  const f = flag ? takeFreshObj : takeFreshFn;
  // @skjs-expect-error Argument 1 must be a fresh literal expression
  f({});
}

export function unionIncompatibleFreshKindsCannotBeNarrowed(
  flag: boolean,
): (x: SKJS_Fresh<object, "object">) => void {
  const f = flag ? takeFreshObj : takeFreshFn;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return f;
}
