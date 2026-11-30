// Regression test: synthetic object-literal indexes must not leak into keyof (#1237).

function testSyntheticLiteralIndexKeyof(): void {
  const obj = { a: 1, b: "hi" };
  const okA: keyof typeof obj = "a";
  const okB: keyof typeof obj = "b";

  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bogusStr: keyof typeof obj = "does_not_exist";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bogusNum: keyof typeof obj = 42;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const emptyRecord: Record<keyof typeof obj, number> = {};
  const validRecord: Record<keyof typeof obj, number> = { a: 1, b: 2 };
}
