// Soundness tests for overload body-trial checking of assertion and
// type-predicate signatures (follow-up to #583 / #1189).
//
// Each lying overload below must be rejected with TS2394:
// 1. `overloadTrialRetType` must not fall back to the overload's raw parameter
//    name when the implementation has fewer parameters or a destructured
//    parameter at that index (which could alias a *different* same-named
//    parameter).
// 2. `overloadTrialParams` must substitute the overload's `this` parameter
//    type instead of keeping a narrower implementation `this`.

// 1. Implementation has fewer parameters than the overload, and its param 0
//    happens to share the name (`b`) of the overload's asserted param 1.
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function lyingFewerParams(a: string, b: unknown): asserts b is string;
function lyingFewerParams(b: string): void {
  void b;
}

// 2. Implementation has a destructured pattern at param 0 and a same-named
//    parameter (`x`) at param 1.
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function lyingDestructuredParam(
  x: { readonly a: unknown },
  y: { readonly a: string },
): asserts x is { readonly a: string };
function lyingDestructuredParam(
  { a }: { readonly a: unknown },
  x: { readonly a: string },
): void {
  void a;
  void x;
}

// 3. Implementation declares a narrower `this: string` than the overload's
//    `this: unknown`, which the trial should not inherit.
// @ts-expect-error Overload signature is not compatible with its implementation signature
function lyingThisOverload(this: unknown): asserts this is string;
function lyingThisOverload(this: string): void {
  void this;
}

// 4. Same positional-remap bug on a `b is string` type-predicate overload.
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function lyingTypePredFewerParams(a: string, b: unknown): b is string;
function lyingTypePredFewerParams(b: string): boolean {
  void b;
  return true;
}

// 5. Class method overload with fewer parameters and same-named param 0.
class OverloadBox {
  // @skjs-expect-error Overload signature is not compatible with its implementation signature
  lyingMethod(a: string, b: unknown): asserts b is string;
  lyingMethod(b: string): void {
    void b;
  }
}

// 6. Preservation: valid overloaded assertion with renamed parameter and
//    explicit `this` parameter keeps passing.
function validRenamedOverload(val: unknown, kind: "str"): asserts val is string;
function validRenamedOverload(val: unknown, kind: "num"): asserts val is number;
function validRenamedOverload(x: unknown, kind: "str" | "num"): void {
  if (kind === "str") {
    if (typeof x !== "string") {
      throw new Error("not str");
    }
  } else {
    if (typeof x !== "number") {
      throw new Error("not num");
    }
  }
}

interface ReadyVal {
  readonly v: string;
}
function validThisOverload(
  this: { readonly v: string | null },
  tag: "ready",
): asserts this is ReadyVal;
function validThisOverload(
  this: { readonly v: string | null },
  tag: string,
): void {
  void tag;
  if (this.v === null) {
    throw new Error("not ready");
  }
}

export {
  lyingFewerParams,
  lyingDestructuredParam,
  lyingThisOverload,
  lyingTypePredFewerParams,
  OverloadBox,
  validRenamedOverload,
  validThisOverload,
};
