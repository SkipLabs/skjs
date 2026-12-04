// Pinning test for `no-self-assign`: assigning a variable or pure property
// chain to itself (`x = x`, `a.b = a.b`, `this.x = this.x`, `arr[0] = arr[0]`)
// has no effect and is almost always a typo.

class Counter {
  count: number = 0;
  reset(count: number): void {
    void count;
    this.count = this.count;
  }
}

// --- Currently missing `no-self-assign` warnings ---

function selfAssignVar(x: number): number {
  x = x;
  return x;
}

function selfAssignProp(obj: { a: number; b: { c: number } }): void {
  obj.a = obj.a;
  obj.b.c = obj.b.c;
}

function selfAssignIndex(arr: [number, number], obj: { a: number }): void {
  arr[0] = arr[0];
  obj["a"] = obj["a"];
  obj.a = obj["a"];
}

// --- Valid assignments (must stay silent) ---

function distinctVars(x: number, y: number): number {
  x = y;
  return x;
}

function distinctProps(obj: { a: number; b: number }): void {
  obj.a = obj.b;
}

function compoundSelfAssign(x: number): number {
  x += x;
  x *= x;
  return x;
}

function callBaseAssign(getBox: () => { v: number }): void {
  getBox().v = getBox().v;
}

function differentIndexAssign(arr: [number, number]): void {
  arr[0] = arr[1];
}
