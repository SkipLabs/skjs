// Regression test: mapped types referencing `typeof <local>` normalize the same
// `typeof` AST node more than once (homomorphic target detection, key
// evaluation, per-key value evaluation) and must reuse the cached expression
// type rather than crashing with "already type checked expression".

function testMappedKeyofTypeof(): void {
  const obj: { readonly a: number; b?: string } = { a: 1 };

  const allNums: { [P in keyof typeof obj]: number } = { a: 1 };
  const allNumsBoth: { [P in keyof typeof obj]: number } = { a: 1, b: 2 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  allNums.a = 2;

  const copy: { [P in keyof typeof obj]: (typeof obj)[P] } = { a: 1 };
  const copyBoth: { [P in keyof typeof obj]: (typeof obj)[P] } = {
    a: 1,
    b: "hi",
  };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badCopy: { [P in keyof typeof obj]: (typeof obj)[P] } = {
    a: "wrong",
  };

  const remapped: { [P in keyof typeof obj as P]: (typeof obj)[P] } = {
    a: 1,
    b: "ok",
  };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  remapped.a = 3;

  // Use unused locals so nothing is flagged.
  const _u1: number =
    allNums.a + allNumsBoth.a + copy.a + copyBoth.a + remapped.a;
  void _u1;
}

function testMappedValueTypeof(): void {
  const x = 42;
  const ok: { [P in "a" | "b"]: typeof x } = { a: 42, b: 42 };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: { [P in "a" | "b"]: typeof x } = { a: 42, b: 99 };
  const _u: number = ok.a + ok.b;
  void _u;
}

function testFlowSensitiveTypeofDistinctSites(v: string | number): void {
  if (typeof v === "string") {
    const mStr: { [P in "k1" | "k2"]: typeof v } = { k1: "a", k2: "b" };
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const badStr: { [P in "k1" | "k2"]: typeof v } = { k1: 1, k2: 2 };
    void mStr;
  } else {
    const mNum: { [P in "k1" | "k2"]: typeof v } = { k1: 1, k2: 2 };
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const badNum: { [P in "k1" | "k2"]: typeof v } = { k1: "a", k2: "b" };
    void mNum;
  }
}
