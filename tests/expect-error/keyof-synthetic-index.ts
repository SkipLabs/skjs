// Pinning test for synthetic object-literal index leaking into keyof (#1237).

function pinSyntheticLiteralIndexKeyof(): void {
  const obj = { a: 1, b: "hi" };
  const okA: keyof typeof obj = "a";
  const okB: keyof typeof obj = "b";

  // BUG (#1237): synthetic object-literal indexes are not filtered out by
  // keyOfFromClauses, so `keyof typeof obj` widens to `string | number | symbol`,
  // accepting nonexistent keys and dropping required keys from `Record`.
  const bogusStr: keyof typeof obj = "does_not_exist";
  const bogusNum: keyof typeof obj = 42;
  const emptyRecord: Record<keyof typeof obj, number> = {};
}
