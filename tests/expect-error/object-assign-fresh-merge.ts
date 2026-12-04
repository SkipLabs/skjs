// Tests for SKJS_Fresh<T>, SKJS_AssignSource, SKJS_AssignMerge<T, S>, and
// fresh-target Object.assign overloads (#1226).

// --- Case 1: Fresh object literal target ---

export function assignFreshEmpty(): { a: number; b: string } {
  return Object.assign({}, { a: 1 }, { b: "hi" });
}

export function assignFreshOverride(): { a: string; b: number } {
  return Object.assign({ a: 1, b: 2 }, { a: "overridden" });
}

export function assignFreshWrongReturnTypeRejected(): { a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign({}, { a: 1 });
}

export function assignFreshClosedSource(
  src: Closed<{ a: number; b: string }>,
): { a: number; b: string } {
  return Object.assign({}, src);
}

export function assignFreshNoopPrimitive(
  flag: boolean,
): { a: number } | { a: number; b: string } {
  return Object.assign({ a: 1 }, flag ? { b: "ok" } : undefined);
}

export function assignFreshNullOnly(): { a: number } {
  return Object.assign({ a: 1 }, null, undefined);
}

export function assignFreshNested(): { a: number; b: string } {
  return Object.assign({}, Object.assign({}, { a: 1 }), { b: "hi" });
}

// Type-marked overload travels with aliases (no AST Object.assign hard-coding).
export function assignFreshAliased(): { a: number; b: string } {
  const merge = Object.assign;
  return merge({}, { a: 1 }, { b: "hi" });
}

// Fresh array target is rejected by the fresh-object/function overloads, while
// valid numeric index writes still match the WritablePatch in-place overload.
export function assignFreshArrayExtraFieldRejected(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign([1, 2], { a: 1 });
}

export function assignFreshArrayIndexWritable(): readonly number[] {
  return Object.assign([1, 2], { 0: 99 });
}

// SKJS_Fresh cannot be laundered through function subtyping.
declare function takeFreshObj(x: SKJS_Fresh<{ a: number }, "object">): void;
export function cannotLaunderFreshParam(): (x: { a: number }) => void {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return takeFreshObj;
}

// Abstract SKJS_AssignSource cannot narrow to Closed<{}>, optional typed fields,
// or SKJS_AssignSource<"function">, and merging it does not pretend target fields survive.
export function assignSourceNotClosedEmpty(
  x: SKJS_AssignSource<"object">,
): Closed<{}> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

export function assignSourceNotOptionalNumber(x: SKJS_AssignSource<"object">): {
  a?: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

export function assignSourceObjectNotFunction(
  x: SKJS_AssignSource<"object">,
): SKJS_AssignSource<"function"> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

export function assignMergeAbstractSourceDegrades(
  x: SKJS_AssignSource<"object">,
): { a: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign({ a: 1 }, x);
}

// Fresh object literal with open source must stay rejected (open source may carry
// hidden own enumerable "__proto__", mutating prototype via [[Set]]).
export function assignFreshOpenSourceRejected(src: { a: number }): {
  a: number;
} {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign({}, src);
}

// Fresh object literal with explicit "__proto__" key must stay rejected.
export function assignFreshProtoKeyRejected(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign({}, { ["__proto__"]: {} });
}

// Fresh object literal with string primitive source must stay rejected (copies "0", "1", ...).
export function assignFreshStringSourceRejected(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign({}, "abc");
}

// Fresh object literal with indexed literal source must stay rejected.
export function assignFreshIndexedLiteralSourceRejected(): object {
  const s = { a: 1 };
  const m: { [k: string]: number } = s;
  m["b"] = 2;
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign({}, s);
}

// Non-fresh variable target must NOT match the SKJS_Fresh overload (stays rejected).
export function assignNonFreshTargetCannotAddFields(): object {
  const target = { a: 1 };
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign(target, { b: 2 });
}

// --- Case 2: Fresh arrow function target ---

export function assignArrowFn(): number {
  const fn = Object.assign((x: number): number => x + 1, {
    tag: "inc",
    count: 10,
  });
  return fn(fn.count) + fn.tag.length;
}

export function assignAsyncArrowFn(): Promise<number> {
  const fn = Object.assign(async (x: number): Promise<number> => x + 1, {
    label: "async-inc",
  });
  return fn(fn.label.length);
}

export function assignArrowFnClosedSource(
  meta: Closed<{ tag: string }>,
): ((x: number) => number) & { tag: string } {
  return Object.assign((x: number): number => x, meta);
}

// Arrow function target with forbidden non-writable/poisoned keys must stay rejected.
export function assignArrowFnLengthRejected(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign((x: number): number => x, { length: 5 });
}

export function assignArrowFnNameRejected(): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign((x: number): number => x, { name: "bad" });
}

export function assignArrowFnOpenSourceRejected(meta: { tag: string }): object {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign((x: number): number => x, meta);
}
