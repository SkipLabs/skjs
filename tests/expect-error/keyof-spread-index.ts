// Pinning test for internal open-spread excess indexes leaking into keyof (#1237).

function pinOpenSpreadIndexKeyof(): void {
  const base: { a: number } = { a: 1 };
  const copy = { ...base, b: "hi" };
  const okA: keyof typeof copy = "a";
  const okB: keyof typeof copy = "b";

  // BUG (#1237): open object spreads add internal `SKJS_ObjectSpread: unknown`
  // excess indexes which leak `string | number | symbol` into `keyof typeof copy`.
  const bogusStr: keyof typeof copy = "nonexistent";
  const bogusNum: keyof typeof copy = 99;
  const emptyRecord: Record<keyof typeof copy, number> = {};
}

function pinSpreadWithRealUserIndex(): void {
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
