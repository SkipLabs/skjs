// Test for `no-useless-catch`: a `catch (e) { throw e; }` clause that only
// rethrows the caught exception without any other action is redundant and
// emits a `no-useless-catch` warning.

function mayThrow(): void {
  throw new Error("boom");
}

// --- Useless catches (must warn) ---

function uselessCatchOnly(): void {
  try {
    mayThrow();
    // @skjs-expect-warning Unnecessary 'catch' clause
  } catch (e) {
    throw e;
  }
}

function uselessCatchWithFinally(): void {
  let done = false;
  try {
    mayThrow();
    // @skjs-expect-warning Unnecessary 'catch' clause
  } catch (err) {
    throw err;
  } finally {
    done = true;
    void done;
  }
}

// --- Useful / non-redundant catches (must stay silent) ---

function catchWithSideEffect(log: (e: unknown) => void): void {
  try {
    mayThrow();
  } catch (e) {
    log(e);
    throw e;
  }
}

function catchWrappingError(): void {
  try {
    mayThrow();
  } catch (e) {
    void e;
    throw new Error("wrapped");
  }
}

function catchThrowingOther(other: Error): void {
  try {
    mayThrow();
  } catch (e) {
    void e;
    throw other;
  }
}

function catchThrowingOtherDirectly(other: Error): void {
  try {
    mayThrow();
  } catch (_e) {
    throw other;
  }
}

function catchSwallowingError(): void {
  try {
    mayThrow();
  } catch (_e) {
    // intentionally ignored
  }
}

function catchWithoutBinding(fallback: Error): void {
  try {
    mayThrow();
  } catch {
    throw fallback;
  }
}
