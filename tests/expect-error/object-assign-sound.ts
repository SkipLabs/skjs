// Tests for sound partial support of direct Object.assign(target, ...sources) calls (#1226).

// --- Case 1: Fresh object literal target ---

export function assignFreshEmpty(): { a: number; b: string } {
  return Object.assign({}, { a: 1 }, { b: "hi" });
}

export function assignFreshOverride(): { a: string; b: number } {
  return Object.assign({ a: 1, b: 2 }, { a: "overridden" });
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

// Method bodies on a fresh object literal target see post-merge field types.
export function assignFreshMethodSeesPostMerge(): string {
  const obj = Object.assign(
    {
      a: 1,
      m(): string {
        return this.a;
      },
    },
    { a: "overridden" },
  );
  return obj.m();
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

// --- Case 3: Sound in-place mutation of an existing object ---

export function assignInPlaceWritable(target: { a: number; b: string }): {
  a: number;
  b: string;
} {
  Object.assign(target, { a: 42 });
  return target;
}

export function assignInPlaceClosedPatch(
  target: { a: number; readonly b: string },
  patch: Closed<{ a?: number }>,
): { a: number; readonly b: string } {
  return Object.assign(target, patch);
}

export function assignInPlaceUnionTarget(
  target: { a: number; x: string } | { a: number; y: boolean },
): void {
  Object.assign(target, { a: 99 });
}

export function assignInPlaceWritableIndex(target: {
  [k: string]: number;
}): void {
  Object.assign(target, { a: 1, b: 2 });
}

export function assignInPlaceNarrowingInvalidated(target: {
  a: number | string;
}): number {
  if (typeof target.a === "number") {
    Object.assign(target, { a: "now a string" });
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return target.a;
  }
  return 0;
}

export function assignInPlaceReturnTypeNotStale(target: {
  a: number | string;
}): number {
  if (typeof target.a === "number") {
    const r = Object.assign(target, { a: "now a string" });
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return r.a;
  }
  return 0;
}

// --- Unsound in-place cases that must stay rejected ---

export function assignInPlaceIncompatibleType(target: { a: number }): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { a: "not a number" });
}

export function assignInPlaceReadonly(target: { readonly a: number }): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { a: 2 });
}

export function assignInPlaceMissingField(target: { a: number }): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { b: 2 });
}

export function assignInPlaceOpenSource(
  target: { a: number },
  src: { a: number },
): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, src);
}

export function assignInPlaceIndexedLiteralSourceRejected(target: {
  a: number;
}): void {
  const s = { a: 1 };
  const m: { [k: string]: number } = s;
  m["b"] = 2;
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, s);
}

export function assignInPlaceAliasedRejected(target: { a: number }): void {
  const f = Object.assign;
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  f(target, { a: 2 });
}
