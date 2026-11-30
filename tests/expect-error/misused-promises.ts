// #1229: Warn when a Promise/thenable-returning function is provided where a
// pure `void` return is expected (`@typescript-eslint/no-misused-promises`).
// Pinned before the fix: currently all of these are accepted silently with no
// warning.

type MyThenable = {
  then(onfulfilled: (value: number) => void): void;
};

function runSync(cb: () => void): void {
  cb();
}

function runOptional(cb?: () => void): void {
  if (cb !== undefined) {
    cb();
  }
}

function runGeneric<R>(cb: () => R): R {
  return cb();
}

function runOverloaded(cb: () => Promise<number>): void;
function runOverloaded(cb: () => void): void;
function runOverloaded(cb: (() => Promise<number>) | (() => void)): void {
  void cb();
}

async function asyncDecl(): Promise<number> {
  return 1;
}

// 1. Variable initializers and assignments
function misusedVariableAndAssignment(b: boolean, thenable: MyThenable): void {
  const f1: () => void = async () => 42;
  const f2: () => void = async () => {};
  const f3: () => void = () => Promise.resolve(1);
  const f4: () => void = asyncDecl;
  let f5: () => void = () => {};
  f5 = async () => 1;
  const f6: () => void = () => (b ? Promise.resolve(1) : 1);
  const f7: () => void = () => thenable;
  const f8: (() => void) | undefined = async () => 1;
  const asyncFn = async () => 1;
  const syncFn = () => 2;
  const f9: () => void = b ? asyncFn : syncFn;
  f1();
  f2();
  f3();
  f4();
  void f5();
  f6();
  f7();
  if (f8 !== undefined) {
    f8();
  }
  f9();
}

function misusedFromConstrained<T extends Promise<number>>(
  get: () => T,
): () => void {
  return get;
}

// 2. Call arguments and parameter defaults
function misusedCallArguments(items: number[]): void {
  runSync(async () => 42);
  runSync(async () => {});
  items.forEach(async (x) => {
    void (await Promise.resolve(x));
  });
  runGeneric<void>(async () => 42);
  runOptional(async () => 42);
}

function misusedDefaultParam(cb: () => void = async () => 42): void {
  void cb();
}

// 3. Return statement
function misusedReturn(): () => void {
  return async () => 42;
}

// 4. Object properties, records, arrays, tuples
function misusedContainers(): void {
  const cfg: { onClick: () => void } = { onClick: async () => 42 };
  const rec: Record<string, () => void> = { save: async () => 42 };
  const arr: (() => void)[] = [async () => 42];
  const roArr: readonly (() => void)[] = [async () => 42];
  const tup: [() => void, number] = [async () => 42, 1];
  arr.push(async () => 42);
  cfg.onClick();
  const save = rec["save"];
  if (save !== undefined) {
    save();
  }
  const first = arr[0];
  if (first !== undefined) {
    first();
  }
  const roFirst = roArr[0];
  if (roFirst !== undefined) {
    roFirst();
  }
  tup[0]();
}

// 5. Class implements and extends
interface SyncRunner {
  run(): void;
}

class AsyncImplRunner implements SyncRunner {
  async run(): Promise<void> {
    await Promise.resolve(undefined);
  }
}

class BaseSyncRunner {
  run(): void {}
}

class AsyncSubRunner extends BaseSyncRunner {
  async run(): Promise<void> {
    await Promise.resolve(undefined);
  }
}

// 6. Negative cases: must NEVER warn
type OverloadedSource = ((x: number) => Promise<void>) & ((x: string) => void);

function validPromiseAndVoidUses(
  u: unknown,
  overloadedSrc: OverloadedSource,
): void {
  const ok1: () => void = () => 42;
  const ok2: () => void = () => {};
  const ok3: () => void = () => {
    void Promise.resolve(1);
  };
  const ok4: () => Promise<number> = async () => 42;
  const ok5: () => Promise<void> = async () => {};
  const ok6: (() => void) | (() => Promise<number>) = async () => 42;
  const ok7: (() => void) | (() => Promise<void>) = async () => {};
  const ok8: (() => void) | (() => unknown) = async () => 42;
  const ok9: () => void | Promise<void> = async () => {};
  const ok10: () => unknown = async () => 42;
  const ok11: () => void = () => u;
  const ok12: () => void = () => {
    throw new Error("boom");
  };
  const p: Promise<number> = runGeneric(async () => 42);
  runOverloaded(async () => 42);
  const okOverload: (x: string) => void = overloadedSrc;
  ok1();
  ok2();
  ok3();
  void ok4();
  void ok5();
  void ok6();
  void ok7();
  void ok8();
  void ok9();
  void ok10();
  ok11();
  ok12();
  void p;
  okOverload("a");
}
