// Tests for SKJS_WritablePatch<T> and sound in-place Object.assign support (#1226).
// Currently pinned to pre-change behavior (all Object.assign calls fail with SKJS2085).

// --- Sound in-place Object.assign cases ---

export function assignInPlaceWritable(target: { a: number; b: string }): {
  a: number;
  b: string;
} {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { a: 42 });
  // @skjs-expect-error Unreachable code detected
  return target;
}

export function assignInPlaceZeroSources(target: { a: number }): { a: number } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign(target);
}

export function assignInPlaceMultipleAndNoopPrimitives(target: {
  a: number;
  b: string;
}): { a: number; b: string } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign(target, { a: 1 }, null, undefined, false, 0, {
    b: "ok",
  });
}

export function assignInPlaceClosedPatch(
  target: { a: number; readonly b: string },
  patch: Closed<{ a?: number }>,
): { a: number; readonly b: string } {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign(target, patch);
}

export function assignInPlaceUnionTarget(
  target: { a: number; x: string } | { a: number; y: boolean },
): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { a: 99 });
}

export function assignInPlaceWritableIndex(target: {
  [k: string]: number;
}): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { a: 1, b: 2 });
}

class MutableBox {
  a: number = 1;
  readonly b: string = "hi";
}

export function assignInPlaceClassInstance(box: MutableBox): MutableBox {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return Object.assign(box, { a: 2 });
}

// Type-marked overload travels with aliases (no AST Object.assign hard-coding).
export function assignInPlaceAliasedSound(target: { a: number }): {
  a: number;
} {
  const f = Object.assign;
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  return f(target, { a: 2 });
}

// Assigning Object.assign to a sound function type works via the sound overload.
export function assignToSoundFunctionType(): (
  t: { a: number },
  s: Closed<{ a?: number }>,
) => { a: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign;
}

export function assignInPlaceNarrowingInvalidated(target: {
  a: number | string;
}): number {
  if (typeof target.a === "number") {
    // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
    Object.assign(target, { a: "now a string" });
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    // @skjs-expect-error Unreachable code detected
    return target.a;
  }
  return 0;
}

export function assignInPlaceReturnTypeNotStale(target: {
  a: number | string;
}): number {
  if (typeof target.a === "number") {
    // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
    const r = Object.assign(target, { a: "now a string" });
    // @skjs-expect-error Cannot access a property on type 'never'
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

export function assignInPlaceReadonlyWithWritableIndex(target: {
  readonly a: number;
  [k: string]: number;
}): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { a: 2 });
}

export function assignInPlaceMissingField(target: { a: number }): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { b: 2 });
}

export function assignInPlaceUnionTargetMissingOnOneBranch(
  target: { a: number; x: string } | { a: number; y: boolean },
): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { x: "hi" });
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

export function assignInPlaceProtoKeyRejected(target: {
  [k: string]: unknown;
}): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { ["__proto__"]: {} });
}

export function assignInPlaceStringSourceRejected(target: {
  [k: string]: unknown;
}): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, "abc");
}

export function assignInPlaceAbstractTargetRejected<T extends { a: number }>(
  target: T,
): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, { a: 1 });
}

class SecretBox {
  private a: number = 1;
}

export function assignInPlacePrivateFieldRejected(box: SecretBox): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(box, { a: 2 });
}

export function assignToUnsoundOpenSourceFnRejected(): (
  t: { a: number },
  s: { a: number },
) => { a: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign;
}

export function assignToUnsoundReadonlyTargetFnRejected(): (
  t: { readonly a: number },
  s: Closed<{ a: number }>,
) => { readonly a: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Object.assign;
}
