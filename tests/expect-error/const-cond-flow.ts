// Pinning tests for constant `true` / `false` control-flow pruning in `if`,
// ternary (`?:`), `&&`, and `||`:
// - A branch guarded by literal `true` always runs (establishes definite
//   assignment), while the opposing dead branch neither leaks writes nor
//   invalidates outer field refinements.
// - Expression types for `true ? a : b` still keep both arms (matching tsc),
//   and dead branches still receive type diagnostics.

function takesNum(n: number): number {
  return n;
}

function mutateBox(o: { v: string | null }): boolean {
  o.v = null;
  return true;
}

// 1. `if (true)` / `if (false)` definite assignment and dead-branch isolation.
function ifTrueDefiniteAssign(): number {
  let y: number;
  if (true) {
    y = 1;
  }
  // @skjs-expect-error Variable 'y' is used before being assigned
  return y;
}

function ifFalseElseDefiniteAssign(): number {
  let y: number;
  if (false) {
    // dead
  } else {
    y = 2;
  }
  // @skjs-expect-error Variable 'y' is used before being assigned
  return y;
}

function ifTrueDeadElseWriteNoLeak(a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  if (true) {
    // live
  } else {
    y = b;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return y;
}

function ifFalseDeadThenWriteNoLeak(a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  if (false) {
    y = b;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return y;
}

function ifTrueDeadElseCallDoesNotInvalidate(o: { v: string | null }): string {
  if (o.v === null) {
    return "empty";
  }
  if (true) {
    // live
  } else {
    const _ = mutateBox(o);
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

function ifFalseDeadThenCallDoesNotInvalidate(o: { v: string | null }): string {
  if (o.v === null) {
    return "empty";
  }
  if (false) {
    const _ = mutateBox(o);
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

// 2. Ternary `true ? ... : ...` / `false ? ... : ...`.
function ternaryTrueDefiniteAssign(): number {
  let y: number;
  const _ = true ? (y = 1) : 0;
  // @skjs-expect-error Variable 'y' is used before being assigned
  return y;
}

function ternaryFalseDefiniteAssign(): number {
  let y: number;
  const _ = false ? 0 : (y = 2);
  // @skjs-expect-error Variable 'y' is used before being assigned
  return y;
}

function ternaryTrueDeadElseWriteNoLeak(a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  const _ = true ? 1 : (y = b);
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return y;
}

function ternaryFalseDeadThenWriteNoLeak(a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  const _ = false ? (y = b) : 1;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return y;
}

function ternaryTrueDeadElseCallDoesNotInvalidate(o: {
  v: string | null;
}): string {
  if (o.v === null) {
    return "empty";
  }
  const _ = true ? 1 : mutateBox(o);
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

function ternaryFalseDeadThenCallDoesNotInvalidate(o: {
  v: string | null;
}): string {
  if (o.v === null) {
    return "empty";
  }
  const _ = false ? mutateBox(o) : 1;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

// Expression type of `true ? 1 : "a"` stays `1 | "a"` (matching tsc).
function ternaryConstResultKeepsUnion(): number {
  const v = true ? 1 : "a";
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return v;
}

// 3. Logical `&&` and `||` with literal `true` / `false` LHS.
function andTrueDefiniteAssign(): number {
  let y: number;
  const _ = true && (y = 1);
  // @skjs-expect-error Variable 'y' is used before being assigned
  return y;
}

function orFalseDefiniteAssign(): number {
  let y: number;
  const _ = false || (y = 2);
  // @skjs-expect-error Variable 'y' is used before being assigned
  return y;
}

function andFalseDeadRhsWriteNoLeak(a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  const _ = false && (y = b);
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return y;
}

function orTrueDeadRhsWriteNoLeak(a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  const _ = true || (y = b);
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return y;
}

function andFalseDeadRhsCallDoesNotInvalidate(o: { v: string | null }): string {
  if (o.v === null) {
    return "empty";
  }
  const _ = false && mutateBox(o);
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

function orTrueDeadRhsCallDoesNotInvalidate(o: { v: string | null }): string {
  if (o.v === null) {
    return "empty";
  }
  const _ = true || mutateBox(o);
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

// 4. Soundness: non-literal `boolean` conditions must NOT prune branches, and
//    dead branches must still be type-checked for errors.
function nonLiteralBoolDoesNotPrune(flag: boolean): number {
  let y: number;
  if (flag) {
    y = 1;
  }
  // @ts-expect-error Variable 'y' is used before being assigned
  return y;
}

function deadTernaryArmStillChecked(): number {
  // @ts-expect-error Argument is not assignable to the parameter's type
  return true ? 1 : takesNum("bad");
}

function deadAndRhsStillChecked(): boolean {
  // @ts-expect-error Argument is not assignable to the parameter's type
  return false && takesNum("bad") > 0;
}
