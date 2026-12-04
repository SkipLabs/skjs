// Tests for SKJS_Fresh<T>, SKJS_AssignSource<T>, SKJS_AssignMerge<T, S>, and
// fresh-target Object.assign overloads (#1226).
// Currently pinned to pre-change behavior (fresh-target merging calls fail with SKJS2085).

// --- Case 1: Fresh object literal target ---

export function assignFreshEmpty(): { a: number; b: string } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign({}, { a: 1 }, { b: "hi" });
}

export function assignFreshOverride(): { a: string; b: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign({ a: 1, b: 2 }, { a: "overridden" });
}

export function assignFreshClosedSource(
  src: Closed<{ a: number; b: string }>,
): { a: number; b: string } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign({}, src);
}

export function assignFreshNoopPrimitive(
  flag: boolean,
): { a: number } | { a: number; b: string } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign({ a: 1 }, flag ? { b: "ok" } : undefined);
}

export function assignFreshNullOnly(): { a: number } {
  return Object.assign({ a: 1 }, null, undefined);
}

export function assignFreshNested(): { a: number; b: string } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign({}, Object.assign({}, { a: 1 }), { b: "hi" });
}

// Type-marked overload travels with aliases (no AST Object.assign hard-coding).
export function assignFreshAliased(): { a: number; b: string } {
  const merge = Object.assign;
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return merge({}, { a: 1 }, { b: "hi" });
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
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  const fn = Object.assign((x: number): number => x + 1, {
    tag: "inc",
    count: 10,
  });
  // @skjs-expect-error This expression is not callable
  return fn(fn.count) + fn.tag.length;
}

export function assignAsyncArrowFn(): Promise<number> {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  const fn = Object.assign(async (x: number): Promise<number> => x + 1, {
    label: "async-inc",
  });
  // @skjs-expect-error This expression is not callable
  return fn(fn.label.length);
}

export function assignArrowFnClosedSource(
  meta: Closed<{ tag: string }>,
): ((x: number) => number) & { tag: string } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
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
