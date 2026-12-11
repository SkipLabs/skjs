// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function breaksInSwitch(b: boolean): number {
  switch (b) {
    case true:
      break;
    default:
      break;
  }
}

// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function breakInLoop(): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (true) {
    break;
  }
}

function throwInForIncr(): void {
  throw new Error("boom");
}

// `continue` inside a `for` loop executes the increment expression before the
// next iteration. When the increment can throw, the `for` loop can exit via
// that exception, which runs an enclosing `finally` (and can therefore break an
// enclosing `while (true)` and fall through an `if` branch).
// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function forContinueIncrThrowsFallsThroughFunction(): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (true) {
    try {
      for (let i = 0; true; throwInForIncr()) {
        continue;
      }
    } finally {
      // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
      break;
    }
  }
}

function forContinueIncrThrowsInIfBranch(x: string | number): string {
  if (typeof x === "number") {
    // @skjs-expect-warning Invalid loop: its body allows only one iteration
    while (true) {
      try {
        for (let i = 0; true; throwInForIncr()) {
          continue;
        }
      } finally {
        // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
        break;
      }
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// `await` can throw if the awaited promise rejects, so a `while (true)` loop
// containing `await` can exit exceptionally into an enclosing `finally`.
async function awaitThrowsInIfBranch(
  x: string | number,
  p: Promise<void>,
): Promise<string> {
  if (typeof x === "number") {
    // @skjs-expect-warning Invalid loop: its body allows only one iteration
    while (true) {
      try {
        while (true) {
          await p;
        }
      } finally {
        // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
        break;
      }
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Array/call spread invokes `[Symbol.iterator]` and `.next()`, which can throw.
function spreadThrowsInIfBranch(
  x: string | number,
  iter: Iterable<number>,
): string {
  if (typeof x === "number") {
    // @skjs-expect-warning Invalid loop: its body allows only one iteration
    while (true) {
      try {
        while (true) {
          const _a = [...iter];
        }
      } finally {
        // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
        break;
      }
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Positive: a `for` loop whose body always returns never reaches the increment,
// so a throwing increment does not make the loop throw or fall through.
function forBodyAlwaysReturnsNeverRunsIncr(): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (let i = 0; true; throwInForIncr()) {
    return 1;
  }
}

// Positive: a `for` loop whose body continues with a non-throwing increment
// still loops forever and does not fall through.
function forContinuePureIncrLoopsForever(): number {
  for (let i = 0; true; i++) {
    continue;
  }
}

// Positive: an `if` whose `then` branch cannot fall through because of a
// genuinely infinite loop narrows the surviving `else` path.
function ifInfiniteLoopNarrowsAfter(x: string | number): string {
  if (typeof x === "number") {
    while (true) {
      // no break, no throw
    }
  }
  return x;
}

// Positive: a bare block executes unconditionally when it falls through, so
// writes, narrowings, and definite assignments inside it survive after the
// block (matching `tsc`).
function bareBlockDefiniteAssignment(): string {
  let x: string;
  {
    x = "ok";
  }
  return x;
}

function bareBlockReassignment(): string {
  let x: string | number = 1;
  {
    x = "ok";
  }
  return x;
}

function bareBlockReturnGuardNarrows(x: string | number): string {
  {
    if (typeof x === "number") {
      return "num";
    }
  }
  return x;
}

// Negative: a conditional write inside a bare block still keeps the untouched
// pre-block type.
function bareBlockConditionalWriteKeepsPreState(cond: boolean): string {
  let x: string | number = 1;
  {
    if (cond) {
      x = "ok";
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// `for..of` invokes `[Symbol.iterator]` and `.next()`, which can throw at
// runtime even when `iterable` is a plain variable and the body does not throw.
// @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
function forOfThrowsFallsThroughFunction(iter: Iterable<number>): number {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  while (true) {
    try {
      while (true) {
        for (const _v of iter) {
        }
      }
    } finally {
      // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
      break;
    }
  }
}

function forOfThrowsInIfBranch(
  x: string | number,
  iter: Iterable<number>,
): string {
  if (typeof x === "number") {
    // @skjs-expect-warning Invalid loop: its body allows only one iteration
    while (true) {
      try {
        while (true) {
          for (const _v of iter) {
          }
        }
      } finally {
        // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
        break;
      }
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Optional property access (`o?.a`) invokes getters when `o` is non-nullish,
// which can throw at runtime.
function optionalDotThrowsInIfBranch(
  x: string | number,
  o: { readonly a: number } | undefined,
): string {
  if (typeof x === "number") {
    // @skjs-expect-warning Invalid loop: its body allows only one iteration
    while (true) {
      try {
        while (true) {
          const _v = o?.a;
        }
      } finally {
        // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
        break;
      }
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Object spread (`{ ...o }`) reads own enumerable properties via getters,
// which can throw at runtime.
function objectSpreadThrowsInIfBranch(
  x: string | number,
  o: { readonly a: number },
): string {
  if (typeof x === "number") {
    // @skjs-expect-warning Invalid loop: its body allows only one iteration
    while (true) {
      try {
        while (true) {
          const _v = { ...o };
        }
      } finally {
        // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
        break;
      }
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// A `finally` block executes unconditionally before any normal completion of
// `try..finally`, so definite assignments, unconditional reassignments, and
// early-return narrowings inside `finally` survive after the construct
// (matching `tsc`).
function finallyDefiniteAssignment(): string {
  let x: string;
  try {
    // empty
  } finally {
    x = "ok";
  }
  return x;
}

function finallyReassignment(): string {
  let x: string | number = 1;
  try {
    x = 2;
  } finally {
    x = "ok";
  }
  return x;
}

function finallyReturnGuardNarrows(x: string | number): string {
  try {
    // empty
  } finally {
    if (typeof x === "number") {
      // @skjs-expect-warning Unsafe usage of 'return' in 'finally' block
      return "num";
    }
  }
  return x;
}

// Negative: a conditional write inside `finally` still keeps the pre-finally
// state (including writes from `try`).
function finallyConditionalWriteKeepsPreState(cond: boolean): string {
  let x: string | number = 1;
  try {
    x = 2;
  } finally {
    if (cond) {
      x = "ok";
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}
