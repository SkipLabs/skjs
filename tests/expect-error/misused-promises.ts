// #1229: Warn when a Promise/thenable-returning function is provided where a
// pure `void` return is expected (`@typescript-eslint/no-misused-promises`).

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
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const f1: () => void = async () => 42;
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const f2: () => void = async () => {};
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const f3: () => void = () => Promise.resolve(1);
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const f4: () => void = asyncDecl;
  let f5: () => void = () => {};
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  f5 = async () => 1;
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const f6: () => void = () => (b ? Promise.resolve(1) : 1);
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const f7: () => void = () => thenable;
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const f8: (() => void) | undefined = async () => 1;
  const asyncFn = async () => 1;
  const syncFn = () => 2;
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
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
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  return get;
}

// 2. Call arguments and parameter defaults
function misusedCallArguments(items: number[]): void {
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  runSync(async () => 42);
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  runSync(async () => {});
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  items.forEach(async (x) => {
    void (await Promise.resolve(x));
  });
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  runGeneric<void>(async () => 42);
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  runOptional(async () => 42);
}

// @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
function misusedDefaultParam(cb: () => void = async () => 42): void {
  void cb();
}

// 3. Return statement
function misusedReturn(): () => void {
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  return async () => 42;
}

// 4. Object properties, records, arrays, tuples
function misusedContainers(): void {
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const cfg: { onClick: () => void } = { onClick: async () => 42 };
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const rec: Record<string, () => void> = { save: async () => 42 };
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const arr: (() => void)[] = [async () => 42];
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const roArr: readonly (() => void)[] = [async () => 42];
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
  const tup: [() => void, number] = [async () => 42, 1];
  // @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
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

// @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
class AsyncImplRunner implements SyncRunner {
  async run(): Promise<void> {
    await Promise.resolve(undefined);
  }
}

class BaseSyncRunner {
  run(): void {}
}

// @skjs-expect-warning Promise-returning function provided where a 'void' return was expected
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
