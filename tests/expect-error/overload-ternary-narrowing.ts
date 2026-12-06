// Pinning tests for pruning unreachable ternary (`?:`) arms during overload
// implementation compatibility trials (matching `if`/`else` behavior via
// `blockIfReachable`).

function takesNum(n: number): number {
  return n;
}

function takesStr(s: string): string {
  return s;
}

// 1. Literal equality guard returning distinct literal/primitive types.
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function tagToVal(tag: "s"): number;
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function tagToVal(tag: "n"): string;
function tagToVal(tag: "s" | "n"): number | string {
  return tag === "s" ? 1 : "ok";
}

// 2. `typeof` guard dispatching to distinct helpers / return types.
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function dispatchHelper(x: string): string;
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function dispatchHelper(x: number): number;
function dispatchHelper(x: string | number): string | number {
  return typeof x === "string" ? takesStr(x) : takesNum(x);
}

// 3. Discriminated union guard returning distinct literal types.
type Item = { kind: "a"; a: number } | { kind: "b"; b: string };

// @skjs-expect-error Overload signature is not compatible with its implementation signature
function extractTag(u: { kind: "a"; a: number }): number;
function extractTag(u: { kind: "b"; b: string }): string;
function extractTag(u: Item): number | string {
  return u.kind === "a" ? u.a : "is-b";
}

// 4. Nested 3-way ternary in an overloaded function.
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function threeWay(x: string): number;
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function threeWay(x: number): boolean;
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function threeWay(x: boolean): string;
function threeWay(x: string | number | boolean): number | boolean | string {
  return typeof x === "string"
    ? x.length
    : typeof x === "number"
      ? x > 0
      : x
        ? "yes"
        : "no";
}

// 5. Class method overload using a ternary returning distinct types.
class Converter {
  // @skjs-expect-error Overload signature is not compatible with its implementation signature
  convert(tag: "s"): number;
  // @skjs-expect-error Overload signature is not compatible with its implementation signature
  convert(tag: "n"): string;
  convert(tag: "s" | "n"): number | string {
    return tag === "s" ? 1 : "ok";
  }
}

// 6. Soundness: swapped/incompatible return types in a ternary overload must
//    remain rejected (stricter than tsc's unsound "comparable" rule).
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function badTernaryOverload(x: string): number;
// @skjs-expect-error Overload signature is not compatible with its implementation signature
function badTernaryOverload(x: number): string;
function badTernaryOverload(x: string | number): number | string {
  return typeof x === "string" ? "wrong" : 42;
}

// 7. Soundness: outside overload trials, an unreachable ternary arm whose
//    condition narrows a local to `never` must still be checked.
function outsideOverloadDeadArmStillChecked(x: string): number {
  // @ts-expect-error Argument is not assignable to the parameter's type
  return typeof x === "string" ? x.length : takesNum("bad");
}
