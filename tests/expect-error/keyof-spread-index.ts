// Regression test: internal open-spread excess indexes must not leak into keyof (#1237).

function testOpenSpreadIndexKeyof(): void {
  const base: { a: number } = { a: 1 };
  const copy = { ...base, b: "hi" };
  const okA: keyof typeof copy = "a";
  const okB: keyof typeof copy = "b";

  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bogusStr: keyof typeof copy = "nonexistent";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bogusNum: keyof typeof copy = 99;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const emptyRecord: Record<keyof typeof copy, number> = {};
  const validRecord: Record<keyof typeof copy, number> = { a: 1, b: 2 };
}

function testSpreadWithRealUserIndex(): void {
  const base: { a: number } = { a: 1 };
  const dict: { [k: string]: number } = {};
  const merged1 = { ...dict, b: 2 };
  const merged2 = { ...base, ...dict };
  // Real user-declared string index must still contribute `string | number`.
  const k1: keyof typeof merged1 = "anyKey";
  const k1n: keyof typeof merged1 = 0;
  const k2: keyof typeof merged2 = "anyKey";
  const k2n: keyof typeof merged2 = 0;
}
