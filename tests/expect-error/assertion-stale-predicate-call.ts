// Soundness tests for stale field narrowing when a type-predicate call
// (`isReadyBox(b)` or `b.isReady()`) is followed by another call before the
// narrowing is applied (e.g. `assertCond(b.isReady())`,
// `assertCond(isReadyBox(b))`, or `if (isReadyBox(b) && sideEffect())`).

interface ReadyBox {
  readonly value: string;
}
interface MutableBox {
  value: string | null;
  isReady(): this is ReadyBox;
}
interface PlainMutableBox {
  value: string | null;
}

declare function isReadyBox(b: PlainMutableBox): b is ReadyBox;
declare function isString(x: unknown): x is string;
declare function assertCond(c: boolean): asserts c;
declare function registerCallback(cb: () => void): void;
declare function sideEffect(): boolean;

// 1. `b.isReady()` runs BEFORE `assertCond(...)`; `assertCond` may invoke a
//    callback that mutates `b.value = null` before returning normally.
function staleMethodPredInAssertCond(b: MutableBox): string {
  registerCallback(() => {
    b.value = null;
  });
  assertCond(b.isReady());
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return b.value;
}

// 2. Same hole for a free-function type predicate inside `assertCond(...)`.
function staleFunPredInAssertCond(b: PlainMutableBox): string {
  registerCallback(() => {
    b.value = null;
  });
  assertCond(isReadyBox(b));
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return b.value;
}

// 3. Same hole when a later call runs on the RHS of `&&`.
function stalePredBeforeLogicalAndCall(b: PlainMutableBox): string {
  registerCallback(() => {
    b.value = null;
  });
  if (isReadyBox(b) && sideEffect()) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return b.value;
  }
  return "";
}

// 4. Preservation: field-free / non-field-refining predicates remain valid
//    across `assertCond(...)` (non-captured local cannot be reassigned).
function okPrimitivePredInAssertCond(x: string | number): string {
  assertCond(isString(x));
  return x;
}

class BaseNode {
  readonly kind: string = "base";
}
class SubNode extends BaseNode {
  readonly extra: number = 1;
}
function isSubNode(x: BaseNode): x is SubNode {
  return x instanceof SubNode;
}
function okNominalPredInAssertCond(x: BaseNode): number {
  assertCond(isSubNode(x));
  return x.extra;
}

// 5. Preservation: direct `if (b.isReady())` with no intervening call still
//    narrows `b.value` to `string`.
function okDirectMethodPred(b: MutableBox): string {
  if (b.isReady()) {
    return b.value;
  }
  return "";
}

export {
  staleMethodPredInAssertCond,
  staleFunPredInAssertCond,
  stalePredBeforeLogicalAndCall,
  okPrimitivePredInAssertCond,
  okNominalPredInAssertCond,
  okDirectMethodPred,
};
