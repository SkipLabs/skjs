// Pinning test for `no-self-compare`: comparing a variable or pure property
// chain against itself (`x === x`, `x !== x`, `x < x`, `a.b <= a.b`, etc.)
// is potentially pointless and should emit a `no-self-compare` warning.

class Box {
  value: number = 0;
  same(): boolean {
    return this.value === this.value;
  }
}

// --- Currently missing `no-self-compare` warnings ---

function selfEq(x: number): boolean {
  return x === x;
}

function selfNeq(x: number): boolean {
  return x !== x;
}

function selfSloppyEq(x: number): boolean {
  // @skjs-expect-warning Unexpected '=='; use '===' instead (loose equality coerces its operands)
  return x == x;
}

function selfSloppyNeq(x: number): boolean {
  // @skjs-expect-warning Unexpected '!='; use '!==' instead (loose inequality coerces its operands)
  return x != x;
}

function selfRelational(x: number): boolean {
  const lt = x < x;
  const lte = x <= x;
  const gt = x > x;
  const gte = x >= x;
  return lt || lte || gt || gte;
}

function selfPropAndIndex(
  obj: { a: number; b: { c: string } },
  arr: [number, number],
): boolean {
  const r1 = obj.a === obj.a;
  const r2 = obj.b.c !== obj.b.c;
  const r3 = arr[0] < arr[0];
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
