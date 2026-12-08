// Test for `no-unreachable-loop`: loops (`while`, `for`, `for...of`, `for...in`)
// whose body never loops back (no reachable fallthrough and no reachable
// `continue` targeting that loop) emit a `no-unreachable-loop` warning.

function mayThrow(): void {
  throw new Error("boom");
}

function cleanup(): void {}

// --- Useless `while` loops (must warn) ---

function whileReturn(cond: boolean): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (cond) {
    return 1;
  }
  return 0;
}

function whileThrow(cond: boolean): void {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (cond) {
    throw new Error("stop");
  }
}

function whileBreak(cond: boolean): void {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (cond) {
    break;
  }
}

function whileIfReturnElseBreak(cond: boolean, flag: boolean): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (cond) {
    if (flag) {
      return 1;
    } else {
      break;
    }
  }
  return 0;
}

function whileSwitchBreakThenReturn(cond: boolean, x: number): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (cond) {
    switch (x) {
      case 1:
        break;
      default:
        break;
    }
    return 1;
  }
  return 0;
}

function whileTryReturnFinally(cond: boolean): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (cond) {
    try {
      return 1;
    } finally {
      cleanup();
    }
  }
  return 0;
}

function whileTryCatchBothReturn(cond: boolean): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (cond) {
    try {
      mayThrow();
      return 1;
    } catch (_e) {
      return 2;
    }
  }
  return 0;
}

function whileNestedInnerContinueOuterReturn(a: boolean, b: boolean): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (a) {
    while (b) {
      continue;
    }
    return 1;
  }
  return 0;
}

function whileNestedBothUseless(a: boolean, b: boolean): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (a) {
    // @skjs-expect-warning Invalid loop: its body allows only one iteration
    while (b) {
      break;
    }
    return 1;
  }
  return 0;
}

// --- Useless `for` loops (must warn) ---

function forReturn(): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (let i = 0; i < 10; i++) {
    return i;
  }
  return -1;
}

function forBreak(): void {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (let i = 0; i < 10; i++) {
    break;
  }
}

function forThrow(): void {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (let i = 0; i < 10; i++) {
    throw new Error(String(i));
  }
}

// --- Useless `for...of` and `for...in` loops (must warn) ---

function forOfReturn(xs: readonly number[]): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const x of xs) {
    return x;
  }
  return -1;
}

function forOfBreak(xs: readonly number[]): void {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const x of xs) {
    void x;
    break;
  }
}

function forInReturn(obj: { [k: string]: number }): string {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const k in obj) {
    return k;
  }
  return "";
}

function forInBreak(obj: { [k: string]: number }): void {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (const k in obj) {
    void k;
    break;
  }
}

// --- Legitimate loops that CAN iterate (must stay silent) ---

function whileNormal(n: number): number {
  let i = 0;
  while (i < n) {
    i++;
  }
  return i;
}

function whileConditionalReturn(xs: readonly number[]): number {
  let i = 0;
  while (i < xs.length) {
    const v = xs[i];
    if (v !== undefined && v > 0) {
      return v;
    }
    i++;
  }
  return -1;
}

function whileContinueBeforeBreak(cond: boolean, flag: boolean): void {
  while (cond) {
    if (flag) {
      continue;
    }
    break;
  }
}

function whileSwitchContinue(cond: boolean, x: number): number {
  while (cond) {
    switch (x) {
      case 1:
        continue;
      default:
        break;
    }
    return 1;
  }
  return 0;
}

function whileTryReturnCatchContinue(cond: boolean): number {
  while (cond) {
    try {
      mayThrow();
      return 1;
    } catch (_e) {
      continue;
    }
  }
  return 0;
}

function whileTryReturnCatchFallthrough(cond: boolean): number {
  while (cond) {
    try {
      mayThrow();
      return 1;
    } catch (_e) {
      // retry on error
    }
  }
  return 0;
}

function forNormal(n: number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += i;
  }
  return sum;
}

function forContinueBeforeReturn(n: number): number {
  for (let i = 0; i < n; i++) {
    if (i < 5) {
      continue;
    }
    return i;
  }
  return -1;
}

function forOfConditionalReturn(xs: readonly number[]): number {
  for (const x of xs) {
    if (x > 0) {
      return x;
    }
  }
  return -1;
}

function forInConditionalReturn(obj: { [k: string]: number }): string {
  for (const k in obj) {
    if (k === "target") {
      return k;
    }
  }
  return "";
}

function whileAlwaysFalse(): number {
  while (false) {
    return 1;
  }
  return 0;
}
