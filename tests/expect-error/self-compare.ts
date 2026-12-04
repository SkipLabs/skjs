// Test for `no-self-compare`: comparing a variable or pure property chain
// against itself (`x === x`, `x !== x`, `x < x`, `a.b <= a.b`, etc.) is
// potentially pointless and emits a `no-self-compare` warning.

class Box {
  value: number = 0;
  same(): boolean {
    // @skjs-expect-warning Comparing to itself is potentially pointless
    return this.value === this.value;
  }
}

// --- Self-comparisons (must warn) ---

function selfEq(x: number): boolean {
  // @skjs-expect-warning Comparing to itself is potentially pointless
  return x === x;
}

function selfNeq(x: number): boolean {
  // @skjs-expect-warning Comparing to itself is potentially pointless
  return x !== x;
}

function selfSloppyEq(x: number): boolean {
  // @skjs-expect-warning Unexpected '=='; use '===' instead (loose equality coerces its operands)
  // @skjs-expect-warning Comparing to itself is potentially pointless
  return x == x;
}

function selfSloppyNeq(x: number): boolean {
  // @skjs-expect-warning Unexpected '!='; use '!==' instead (loose inequality coerces its operands)
  // @skjs-expect-warning Comparing to itself is potentially pointless
  return x != x;
}

function selfRelational(x: number): boolean {
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const lt = x < x;
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const lte = x <= x;
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const gt = x > x;
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const gte = x >= x;
  return lt || lte || gt || gte;
}

function selfPropAndIndex(
  obj: { a: number; b: { c: string } },
  arr: [number, number],
): boolean {
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const r1 = obj.a === obj.a;
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const r2 = obj.b.c !== obj.b.c;
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const r3 = arr[0] < arr[0];
  // @skjs-expect-warning Comparing to itself is potentially pointless
  const r4 = obj.a === obj["a"];
  return r1 || r2 || r3 || r4;
}

// --- Valid comparisons (must stay silent) ---

function distinctVars(x: number, y: number): boolean {
  return x === y || x < y;
}

function distinctProps(obj: { a: number; b: number }): boolean {
  return obj.a === obj.b;
}

function callComparison(getNum: () => number): boolean {
  return getNum() === getNum();
}

function differentIndex(arr: [number, number]): boolean {
  return arr[0] === arr[1];
}
