// Test for `no-unsafe-finally`: control-flow statements (`return`, `throw`,
// `break`, `continue`) that exit a `finally` block silently override any
// return value or exception from the `try`/`catch` block.

// --- Unsafe control flow exiting `finally` (must warn) ---

function returnInFinally(): number {
  try {
    return 1;
  } finally {
    // @skjs-expect-warning Unsafe usage of 'return' in 'finally' block
    return 2;
  }
}

function throwInFinally(): number {
  try {
    return 1;
  } finally {
    // @skjs-expect-warning Unsafe usage of 'throw' in 'finally' block
    throw new Error("boom");
  }
}

function breakOuterLoopInFinally(): void {
  // @skjs-expect-warning Invalid loop: its body allows only one iteration
  for (let i = 0; i < 3; i++) {
    try {
      if (i === 1) return;
    } finally {
      // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
      break;
    }
  }
}

function continueOuterLoopInFinally(): void {
  for (let i = 0; i < 3; i++) {
    try {
      if (i === 1) return;
    } finally {
      // @skjs-expect-warning Unsafe usage of 'continue' in 'finally' block
      continue;
    }
  }
}

function breakOuterSwitchInFinally(x: number): void {
  switch (x) {
    case 1:
      try {
        return;
      } finally {
        // @skjs-expect-warning Unsafe usage of 'break' in 'finally' block
        break;
      }
    default:
      break;
  }
}

function continueOuterLoopThroughInnerSwitch(x: number): void {
  for (let i = 0; i < 3; i++) {
    try {
      if (i === 1) return;
    } finally {
      switch (x) {
        case 1:
          // @skjs-expect-warning Unsafe usage of 'continue' in 'finally' block
          continue;
        default:
          break;
      }
    }
  }
}

// --- Safe control flow inside `finally` (must stay silent) ---

function returnInsideClosureInFinally(): number {
  try {
    return 1;
  } finally {
    const helper = (): number => {
      return 42;
    };
    const _n = helper();
    void _n;
  }
}

function throwInsideClosureInFinally(): number {
  try {
    return 1;
  } finally {
    const helper = (): void => {
      throw new Error("deferred");
    };
    void helper;
  }
}

function breakInnerLoopInFinally(): number {
  try {
    return 1;
  } finally {
    for (let i = 0; i < 3; i++) {
      if (i === 1) break;
    }
  }
}

function continueInnerLoopInFinally(): number {
  try {
    return 1;
  } finally {
    for (let i = 0; i < 3; i++) {
      if (i === 1) continue;
    }
  }
}

function breakInnerSwitchInFinally(x: number): number {
  try {
    return 1;
  } finally {
    switch (x) {
      case 1:
        break;
      default:
        break;
    }
  }
}

function normalCleanupInFinally(): number {
  let cleaned = false;
  try {
    return 1;
  } finally {
    cleaned = true;
    void cleaned;
  }
}
