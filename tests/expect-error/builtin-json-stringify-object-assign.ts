// Builtin-stub soundness tests for JSON.stringify and Object.assign
// (see docs/typescript-soundness-holes.md).

///////////////////////////////////////////////////////////////////////////////
// JSON.stringify
///////////////////////////////////////////////////////////////////////////////

// JSON.stringify(undefined) returns undefined at runtime, not string.
function stringifyUndefined(): number {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const s: string = JSON.stringify(undefined);
  return s.length;
}

// JSON.stringify of a function returns undefined at runtime.
function stringifyFunction(): number {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const s: string = JSON.stringify(() => 1);
  return s.length;
}

// JSON.stringify of a symbol returns undefined at runtime.
function stringifySymbol(sym: symbol): number {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const s: string = JSON.stringify(sym);
  return s.length;
}

// JSON.stringify of an unknown value may return undefined at runtime.
function stringifyUnknown(x: unknown): number {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const s: string = JSON.stringify(x);
  return s.length;
}

// JSON.stringify of an object may return undefined at runtime (e.g. a custom
// toJSON() returning undefined, or a replacer returning undefined).
function stringifyObject(o: { a: number }): number {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const s: string = JSON.stringify(o);
  return s.length;
}

// JSON.stringify with a replacer function that may omit the root value.
function stringifyWithReplacer(x: unknown): string | undefined {
  return JSON.stringify(x, (_k: string, v: unknown) => v);
}

// JSON.stringify with a key-allowlist replacer array or null.
function stringifyWithReplacerArray(o: { a: number }): string | undefined {
  return JSON.stringify(o, ["a"]);
}

function stringifyWithNullReplacer(o: { a: number }): string | undefined {
  return JSON.stringify(o, null, 2);
}

// JSON.stringify with a replacer on a typed object: replacer receives nested
// property values (not only the root type), so assuming `v: { a: number }`
// crashes at runtime when stringify visits `o.a` (a number).
function stringifyTypedReplacerSoundness(o: { a: number }): string | undefined {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return JSON.stringify(o, (_k: string, v: { a: number }) => ({
    a: v.a + 1,
  }));
}

// JSON.stringify with a replacer function whose value parameter is unknown.
function stringifyTypedWithUnknownReplacer(o: {
  a: number;
}): string | undefined {
  return JSON.stringify(o, (_k: string, v: unknown): unknown => v);
}

// Safe consumption: narrowing the result handles undefined soundly.
function stringifySafe(x: unknown): number {
  const s: string | undefined = JSON.stringify(x);
  if (s === undefined) {
    return 0;
  }
  return s.length;
}

///////////////////////////////////////////////////////////////////////////////
// Object.assign
///////////////////////////////////////////////////////////////////////////////

// Object.assign is marked SKJS_Unsound in SKJS, with sound partial support
// for direct calls (#1226). Unsound calls still fail with SKJS2085, and
// unannotated local field growth still rejects incompatible uses.
function assignOverwriteType(): number {
  const o: { a: number } = { a: 1 };
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(o, { a: "not a number" });
  return o.a;
}

function assignOverwriteUnannotatedLocal(): number {
  const o = { a: 1 };
  Object.assign(o, { a: "not a number" });
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.a;
}

// Object.assign ignores readonly modifiers on the target.
function assignMutateReadonly(o: { readonly a: number }): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(o, { a: 2 });
}

// Object.assign copies hidden extra properties from open source types, so even
// an apparently disjoint source type can overwrite target properties at runtime.
function assignOpenSourceOverflow(
  target: { a: number },
  source: { b: string },
): number {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, source);
  return target.a;
}
