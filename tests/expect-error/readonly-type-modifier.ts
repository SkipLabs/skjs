// `'readonly'` type modifier is only permitted on array (`T[]`) and tuple
// (`[T, U]`, `[]`) literal types (tsc TS1354). Currently SKJS silently accepts
// `readonly Array<T>` as `ReadonlyArray<T>` (SkipLabs/skjs#76).

type RoArrLit = readonly number[];
type RoTupLit = readonly [number, string];
type RoEmptyTup = readonly [];

// Currently accepted silently (tsc TS1354).
type RoArrayInst = readonly Array<number>;

function checkRoArrayInst(x: RoArrayInst): void {
  __SKJS_show_expanded(x, "readonly number[]");
}

// Other non-literal types are already rejected with TS1354.
// @skjs-expect-error 'readonly' type modifier is only permitted on array and tuple literal types.
type RoObj = readonly { a: number };

// @skjs-expect-error 'readonly' type modifier is only permitted on array and tuple literal types.
type RoPrim = readonly string;

function checkValid(a: RoArrLit, b: RoTupLit, c: RoEmptyTup): void {
  void a;
  void b;
  void c;
}
