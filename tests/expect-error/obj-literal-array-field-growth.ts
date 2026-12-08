// Object-literal fields initialized with array literals (and `as const` or
// conditional expressions containing them) should route through a growable
// `FromObjectField` TVar just like object, closure, and primitive fields, so a
// fresh array/tuple literal can widen to a wider mutable field type (e.g.
// `readonly [0, 1]`, `[0, 1] | null`, `[0, 1] | (2 | 3)[]`, or an index
// signature) while preserving contextual tuple/array selection, clean error
// diagnostics, and full soundness for aliased elements and escaped objects.

function roTupleField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: readonly [0, 1] } = { pair: [0, 1] };
  void o;
}

function nullableTupleField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: [0, 1] | null } = { pair: [0, 1] };
  o.pair = null;
}

function unionTupleField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: [0, 1] | [2, 3] } = { pair: [0, 1] };
  o.pair = [2, 3];
}

function roArrayField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: readonly (0 | 1)[] } = { xs: [0, 1] };
  void o;
}

function nullableArrayField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: (0 | 1)[] | null } = { xs: [0, 1] };
  o.xs = null;
}

function tupleOrArrayFieldTupleArm(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: [0, 1] | (2 | 3)[] } = { xs: [0, 1] };
  o.xs = [2, 3, 2];
}

function tupleOrArrayFieldArrayArm(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: [0, 1] | (2 | 3)[] } = { xs: [2, 3, 2] };
  o.xs = [0, 1];
}

function nestedObjField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { inner: { pair: readonly [0, 1] | null } } = {
    inner: { pair: [0, 1] },
  };
  o.inner.pair = null;
}

function nestedReadonlyArrayOfTuples(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: readonly [0, 1][] } = {
    xs: [
      [0, 1],
      [0, 1],
    ],
  };
  void o;
}

function nestedNullableArrayOfTuples(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: [0, 1][] | null } = { xs: [[0, 1]] };
  o.xs = null;
}

function emptyArrayField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: readonly number[] | null } = { xs: [] };
  o.xs = null;
}

function spreadArrayInNullableField(xs: number[]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { a: number[] | null } = { a: [...xs] };
  o.a = null;
}

function conditionalArrayInField(cond: boolean): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: readonly [0, 1] | null } = {
    pair: cond ? [0, 1] : null,
  };
  void o;
}

function asConstArrayInField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: readonly [0, 1] | null } = {
    // @skjs-expect-warning This 'as const' is unnecessary
    pair: [0, 1] as const,
  };
  o.pair = null;
}

function optionalRoTupleField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair?: readonly [0, 1] } = { pair: [0, 1] };
  void o;
}

function indexSigMixedUnion(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const m: { [k: string]: [0, 1] | (2 | 3)[] } = { a: [0, 1], b: [2, 3, 2] };
  void m;
}

function indexSigRoAndNullable(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const m: { [k: string]: readonly [0, 1] } = { a: [0, 1], b: [0, 1] };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const n: { [k: string]: [0, 1] | null } = { a: [0, 1], b: null };
  void m;
  void n;
}

function genRoTuple<T extends { pair: readonly [0, 1] }>(x: T): T {
  return x;
}

function callGenRoTuple(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = genRoTuple({ pair: [0, 1] });
  const p: readonly [0, 1] = r.pair;
  void p;
}

function genNullableTuple<T extends { pair: [0, 1] | null }>(x: T): T {
  x.pair = null;
  return x;
}

function callGenNullableTuple(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = genNullableTuple({ pair: [0, 1] });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: [0, 1] = r.pair;
  void bad;
}

function unannotatedObjMutate(): void {
  const o = { pair: [0, 1] };
  o.pair = [2, 3];
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: [0, 1] = o.pair;
  void bad;
}

function unannotatedObjPushThenTuple(): void {
  const o = { pair: [0, 1] };
  o.pair.push(2);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: [0, 1] = o.pair;
  void bad;
}

function standaloneFieldUnionRead(): void {
  const o = { xs: [2, 3, 2] };
  const p: [0, 1] | (2 | 3)[] = o.xs;
  void p;
}

function innerAliasRoSoundness(): void {
  const inner: { x: 1 } = { x: 1 };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: readonly [{ readonly x: number }] } = { xs: [inner] };
  void o;
}

// --- Negative & soundness guards (must stay rejected) ---

function badRoTupleField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '2'
  // @skjs-expect-error-line3 is not assignable to type '1'
  const o: { pair: readonly [0, 1] } = { pair: [0, 2] };
  void o;
}

function badNullableTupleField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '2'
  // @skjs-expect-error-line3 is not assignable to type '1'
  const o: { pair: [0, 1] | null } = { pair: [0, 2] };
  void o;
}

function badCrossProductTupleField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: [0, 1] | [2, 3] } = { pair: [0, 2] };
  void o;
}

function badNeitherArmField(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: [0, 1] | (2 | 3)[] } = { pair: [0, 2] };
  void o;
}

function badNestedNullableArrayOfTuples(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '2'
  // @skjs-expect-error-line3 is not assignable to type '1'
  const o: { xs: [0, 1][] | null } = { xs: [[0, 2]] };
  void o;
}

function badIndexSigMixedUnion(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const m: { [k: string]: [0, 1] | (2 | 3)[] } = { a: [0, 2] };
  void m;
}

function aliasedArrayToWiderMutableField(): void {
  const a: [0, 1] = [0, 1];
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { pair: [number, number] } = { pair: a };
  void o;
}

function innerAliasSoundness(): void {
  const inner: { x: 1 } = { x: 1 };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o: { xs: { x: number }[] } = { xs: [inner] };
  void o;
}

function replaceWithRo(x: { pair: readonly [0, 1] }): void {
  x.pair = [0, 1] as const;
}

function escapedMutateToRo(): void {
  const obj = { pair: [0, 1] };
  // @skjs-expect-error Argument is not assignable to the parameter's type
  replaceWithRo(obj);
  obj.pair[0] = 1;
}

function trackedLocalInConditional(cond: boolean): void {
  const localObj = { x: 1 };
  const o: { v: { x: number } | [0, 1] } = { v: cond ? [0, 1] : localObj };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const n: 1 = localObj.x;
  void o;
  void n;
}
