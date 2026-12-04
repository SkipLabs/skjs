// Regression test: internal open-spread excess indexes (`SKJS_ObjectSpread`)
// must not leak into indexed access `T[K]` (`(typeof copy)["nonexistent"]`,
// `(typeof copy)[string]`, `(typeof copy)[symbol]`, `(typeof copy)[typeof sym]`).

declare const mySym: unique symbol;

function testOpenSpreadMissingProp(base: { a: number }): void {
  const copy = { ...base, b: "hi" };
  // @skjs-expect-error Property 'nonexistent' does not exist on this type
  const x: (typeof copy)["nonexistent"] = 123 as unknown;
  void x;
}

function testOpenSpreadStringIndex(base: { a: number }): void {
  const copy = { ...base, b: "hi" };
  // @skjs-expect-error This type has no matching index signature for type 'string'
  const y: (typeof copy)[string] = 123 as unknown;
  void y;
}

function testOpenSpreadSymbolIndex(base: { a: number }): void {
  const copy = { ...base, b: "hi" };
  // @skjs-expect-error This type has no matching index signature for type 'symbol'
  const z: (typeof copy)[symbol] = 123 as unknown;
  void z;
}

function testOpenSpreadMissingSymProp(base: { a: number }): void {
  const copy = { ...base, b: "hi" };
  // @skjs-expect-error This symbol property does not exist on this type
  const w: (typeof copy)[typeof mySym] = 123 as unknown;
  void w;
}

function testOpenSpreadKnownPropsAndRealIndex(
  base: { a: number },
  dict: { [k: string]: number },
): void {
  const copy = { ...base, b: "hi" };
  const okA: (typeof copy)["a"] = 1;
  const okB: (typeof copy)["b"] = "ok";

  const merged = { ...dict, b: 2 };
  const okStr: (typeof merged)[string] = 3;
  const okMissing: (typeof merged)["anything"] = 4;

  const _u: number = okA + okStr + okMissing;
  void _u;
  void okB;
}
