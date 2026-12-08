// A `break` or `continue` leaves the loop body mid-block carrying the state at
// the jump — which a later write in the body can change, so the state after the
// loop is the union of the normal exits and every jump edge, not just the
// body's end-of-block state.

// The break edge leaves with `y === "b"`; the body's end overwrites to "a", so
// only the edge still carries the "b" out. `whileBreakEdge(true, true, …)`
// leaves `y` at "b".
function whileBreakEdge(c: boolean, d: boolean, a: "a", b: "b"): void {
  let y: "a" | "b" = a;
  y = a;
  while (c) {
    if (d) {
      y = b;
      break;
    }
    y = a;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const z1: "a" = y;
}

// A `continue` re-enters the header, whose exit (the condition turning false)
// then leaves the loop with the continue edge's state: `y === "b"` escapes the
// same way.
function whileContinueEdge(c: boolean, d: boolean, a: "a", b: "b"): void {
  let y: "a" | "b" = a;
  y = a;
  while (c) {
    if (d) {
      y = b;
      continue;
    }
    y = a;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const z2: "a" = y;
}

// The same two edges in a `for`. The break path skips the increment; the
// continue path runs it.
function forBreakEdge(d: boolean, a: "a", b: "b"): void {
  let y: "a" | "b" = a;
  y = a;
  for (let i = 0; i < 3; i = i + 1) {
    if (d) {
      y = b;
      break;
    }
    y = a;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const z3: "a" = y;
}

function forContinueEdge(d: boolean, a: "a", b: "b"): void {
  let y: "a" | "b" = a;
  y = a;
  for (let i = 0; i < 3; i = i + 1) {
    if (d) {
      y = b;
      continue;
    }
    y = a;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const z4: "a" = y;
}

// And in a `for … of`.
function forOfBreakEdge(xs: number[], a: "a", b: "b"): void {
  let y: "a" | "b" = a;
  y = a;
  for (const v of xs) {
    if (v > 0) {
      y = b;
      break;
    }
    y = a;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const z5: "a" = y;
}

// The value at the jump is what counts, and only that: a break that carries
// nothing new does not widen the state after the loop.
function guardStaysGreen(c: boolean, d: boolean, a: "a", b: "b"): void {
  let y: "a" | "b" = a;
  y = a;
  while (c) {
    if (d) {
      break;
    }
    y = b;
  }
  const z6: "a" | "b" = y;
}

// A `break` in a switch inside the loop leaves the switch, not the loop: the
// body still ends by overwriting `y`, so nothing but "a" reaches the code
// after the loop, and binding it there stays accepted.
function breakInSwitchBindsToTheSwitch(
  x: number,
  c: boolean,
  a: "a",
  b: "b",
): void {
  let y: "a" | "b" = a;
  y = a;
  while (c) {
    // @skjs-expect-warning This switch has a single branch; use an 'if' statement instead
    switch (x) {
      case 1:
        y = b;
        break;
    }
    y = a;
  }
  const z7: "a" = y;
}

// A `continue` in that switch leaves the loop iteration instead — skipping the
// overwrite — so its edge does reach the code after the loop.
function continueInSwitchBindsToTheLoop(
  x: number,
  c: boolean,
  a: "a",
  b: "b",
): void {
  let y: "a" | "b" = a;
  y = a;
  while (c) {
    // @skjs-expect-warning This switch has a single branch; use an 'if' statement instead
    switch (x) {
      case 1:
        y = b;
        continue;
    }
    y = a;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const z8: "a" = y;
}

// A `break` in a loop inside a switch clause leaves the loop, not the switch:
// the clause then overwrites `y`, so only "a" leaves the switch.
function breakInLoopBindsToTheLoop(
  x: number,
  c: boolean,
  a: "a",
  b: "b",
): void {
  let y: "a" | "b" = a;
  y = a;
  switch (x) {
    case 1:
      // @skjs-expect-warning Invalid loop: its body allows only one iteration
      while (c) {
        y = b;
        break;
      }
      y = a;
      break;
    default:
      break;
  }
  const z9: "a" = y;
}

// SkipLabs/skjs#968 — a `continue` re-enters the loop header, so the header's
// effects apply to the folded edge state, not only to the pre-body entry:
// its writes run again before the loop can exit through that re-entry, and
// its test is checked against values the edge can carry.
type LoopHeaderN = { go(): boolean };

// The header test sees the continue edge's value: `x` is null on that edge,
// so `x.go()` in the header is rejected (tsc: 'x' is possibly 'null').
function whileHeaderTestSeesTheContinueEdge(c: boolean, n: LoopHeaderN): void {
  let x: LoopHeaderN | null = null;
  x = n;
  // @skjs-expect-error Property access is not allowed on this type
  while (x.go()) {
    if (c) {
      x = null;
      continue;
    }
    x = n;
  }
}

function forHeaderTestSeesTheContinueEdge(c: boolean, n: LoopHeaderN): void {
  let x: LoopHeaderN | null = null;
  x = n;
  // @skjs-expect-error Property access is not allowed on this type
  for (let i = 0; x.go(); i = i + 1) {
    if (c) {
      x = null;
      continue;
    }
    x = n;
  }
}

// The header's write `(x = a)` runs again on the continue edge, so the edge's
// "b" is overwritten before the loop can exit through it (tsc accepts).
function whileHeaderWriteReRunsOnContinueEdge(
  d: boolean,
  a: "a",
  b: "b",
): void {
  let x: "a" | "b" = a;
  x = a;
  while ((x = a) !== "a") {
    if (d) {
      x = b;
      continue;
    }
    x = a;
  }
  const y: "a" = x;
}

// The entry path exits through the header as well: its write has run before
// the first test can turn false (tsc accepts).
function whileHeaderWriteRunsOnTheEntryExit(a: "a", b: "b"): void {
  let x: "a" | "b" = b;
  while ((x = a) !== "a") {}
  const y: "a" = x;
}

// Same in a `for`: a continue edge runs the increment, then the header.
function forHeaderWriteReRunsOnContinueEdge(d: boolean, a: "a", b: "b"): void {
  let x: "a" | "b" = a;
  for (let i = 0; (x = a) !== "a"; i = i + 1) {
    if (d) {
      x = b;
      continue;
    }
    x = a;
  }
  const y: "a" = x;
}

function forHeaderWriteRunsOnTheEntryExit(a: "a", b: "b"): void {
  let x: "a" | "b" = b;
  for (let i = 0; (x = a) !== "a"; i = i + 1) {}
  const y: "a" = x;
}

// A `break` skips the header, so its edge's "b" does reach the code after the
// loop (tsc rejects too) — the header write must not overwrite a break edge.
function whileBreakSkipsTheHeaderWrite(d: boolean, a: "a", b: "b"): void {
  let x: "a" | "b" = a;
  while ((x = a) !== "a") {
    if (d) {
      x = b;
      break;
    }
    x = a;
  }
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const y: "a" = x;
}

// With a header increment write, the increment already re-runs on the
// continue edge, so the exit is "a" (tsc agrees).
function forIncrementWriteReRunsOnContinueEdge(
  d: boolean,
  a: "a",
  b: "b",
): void {
  let x: "a" | "b" = a;
  for (x = a; (x = a) !== "a"; x = a) {
    if (d) {
      x = b;
      continue;
    }
    x = a;
  }
  const y: "a" = x;
}

// --- `for`-increment back-edge soundness after `continue` ---
// A `continue` jumps straight to the `for` increment, skipping later writes or
// narrowings in the body. Merging reachable back-edges onto `loopScope` via
// `mergeScopes` preserves pre-body types for bindings untouched before
// `continue`, closing a soundness hole that `tsc --strict` still accepts.

function forIncrAfterContinueSkipsWrite(
  flag: boolean,
  needStr: (s: string) => void,
): void {
  let y: string | null = null;
  // TypeScript unsoundly accepts this; at runtime, flag=true calls
  // needStr(null) on iteration 0.
  // @skjs-expect-error Argument is not assignable to the parameter's type
  for (let i = 0; i < 2; needStr(y)) {
    if (flag) {
      continue;
    }
    y = "ok";
  }
}

function forIncrAfterContinueSkipsNarrowing(
  x: string | null,
  flag: boolean,
  needStr: (s: string) => void,
): void {
  // TypeScript unsoundly accepts this; at runtime, x=null and flag=true calls
  // needStr(null) on iteration 0.
  // @skjs-expect-error Argument is not assignable to the parameter's type
  for (let i = 0; i < 2; needStr(x)) {
    if (flag) {
      continue;
    }
    if (x === null) {
      return;
    }
  }
}

function forIncrAfterContinueSkipsLiteralWrite(
  flag: boolean,
  a: "a",
  b: "b",
  needB: (v: "b") => void,
): void {
  let y: "a" | "b" = a;
  y = a;
  // TypeScript unsoundly accepts this; at runtime, flag=true calls
  // needB("a") on iteration 0.
  // @skjs-expect-error Argument is not assignable to the parameter's type
  for (let i = 0; i < 2; needB(y)) {
    if (flag) {
      continue;
    }
    y = b;
  }
}

// --- Unreachable loop-body fallthrough (`!bodyTerm.mayFallthrough`) ---
// When the end of a loop body is unreachable (e.g. it returns or throws), its
// end-of-block state must not leak into the back-edge or post-loop exit.

function whileBodyAlwaysReturns(x: string | null, a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (x !== null) {
    y = b;
    return a;
  }
  const checkX: null = x;
  return y;
}

function whileContinueAndReturn(
  x: string | null,
  flag: boolean,
  a: "a",
  b: "b",
  c: "c",
): "a" | "b" {
  let y: "a" | "b" | "c" = a;
  y = a;
  while (x !== null) {
    if (flag) {
      y = b;
      x = null;
      continue;
    }
    y = c;
    return a;
  }
  return y;
}

function forBodyAlwaysReturns(x: string | null, a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (; x !== null; y = b) {
    y = b;
    return a;
  }
  const checkX: null = x;
  return y;
}

function forContinueAndReturn(
  flag: boolean,
  a: "a",
  b: "b",
  c: "c",
): "a" | "b" {
  let y: "a" | "b" | "c" = a;
  y = a;
  for (let i = 0; i < 2; i = i + 1) {
    if (flag) {
      y = b;
      continue;
    }
    y = c;
    return a;
  }
  return y;
}

function forOfBodyAlwaysReturns(xs: number[], a: "a", b: "b"): "a" {
  let y: "a" | "b" = a;
  y = a;
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const _v of xs) {
    y = b;
    return a;
  }
  return y;
}

function forOfBreakAndReturn(xs: number[], a: "a", b: "b", c: "c"): "a" | "b" {
  let y: "a" | "b" | "c" = a;
  y = a;
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const v of xs) {
    if (v > 0) {
      y = b;
      break;
    }
    y = c;
    return a;
  }
  return y;
}

function whileHeaderWriteBodyReturns(a: "a", b: "b"): "a" {
  let x: "a" | "b" = b;
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while ((x = a) !== "a") {
    x = b;
    return a;
  }
  return x;
}
