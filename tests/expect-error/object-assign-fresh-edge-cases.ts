// Edge-case soundness tests for SKJS_Fresh, SKJS_AssignSource, SKJS_AssignMerge,
// and fresh-target Object.assign overloads (#1226).
// Currently pinned to pre-fix behavior where these unsound programs are accepted.

// 1. Open spread target `{ ...open }` must NOT be laundered into `Closed<...>`,
// and `{ ...dict }` must NOT drop `dict`'s string index signature.
export function openSpreadTargetNotClosed(open: {
  a: number;
}): Closed<{ a: number; b: number }> {
  return Object.assign({ ...open }, { b: 2 });
}

export function indexedSpreadTargetPreservesIndex(dict: {
  [k: string]: number;
}): Closed<{ b: string }> {
  return Object.assign({ ...dict }, { b: "hi" });
}

// 2. Fresh object literals with literal `__proto__` mutate the target's prototype
// chain, which may define non-writable properties or throwing setters for keys
// written by Object.assign via [[Set]].
export function freshTargetWithLiteralProtoRejected(proto: object): object {
  return Object.assign({ __proto__: proto }, { a: 1 });
}

// 3. Prototype methods on a closed class source are non-enumerable
// (`mayBeOmittedByCopy`), so Object.assign does NOT copy them onto the target
// (calling `merged.greet()` crashes with TypeError at runtime).
class Greeter {
  name: string = "world";
  greet(): string {
    return this.name;
  }
}

export function classPrototypeMethodNotRequired(g: Closed<Greeter>): string {
  const merged = Object.assign({}, g);
  return merged.greet();
}

// 4. Unioning functions with incompatible SKJS_Fresh kinds ("object" vs "function")
// must produce an unsatisfiable freshness constraint rather than dropping one kind.
declare function takeFreshObj(x: SKJS_Fresh<object, "object">): void;
declare function takeFreshFn(x: SKJS_Fresh<object, "function">): void;

export function unionIncompatibleFreshKindsRejected(flag: boolean): void {
  const f = flag ? takeFreshObj : takeFreshFn;
  f({});
}
