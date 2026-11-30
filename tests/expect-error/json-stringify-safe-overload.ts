// Tests for the safe-domain JSON.stringify overload that returns `string`
// (instead of `string | undefined`) when the runtime result is guaranteed to
// be a string. Currently pinned to the pre-change single-signature behavior.

// --- Safe-domain inputs (guaranteed to return `string` at runtime) ---

export function stringifyString(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify("hello");
}

export function stringifyNumber(n: number): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(n);
}

export function stringifyBoolean(b: boolean): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(b);
}

export function stringifyNull(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(null);
}

export function stringifySafeUnion(
  v: string | number | boolean | null,
): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(v);
}

export function stringifySafeWithNullAndSpace(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(42, null, 2);
}

export function stringifySafeWithArrayReplacer(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify("ok", ["a", 0], "  ");
}

export function stringifySafeWithUndefinedReplacer(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(true, undefined, undefined);
}

export function stringifyDate(d: Date): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(d);
}

class SafeSerializable {
  readonly id: number = 1;
  toJSON(): string {
    return "safe";
  }
}

export function stringifyCustomToJSONClass(x: SafeSerializable): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(x);
}

export function stringifyCustomToJSONLiteral(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify({
    toJSON(key: string): number {
      return key.length;
    },
  });
}

export function stringifyCustomToJSONArrow(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify({ toJSON: (): null => null });
}

// --- Unsafe inputs (must still return `string | undefined`) ---

export function stringifyMaybeUndefined(x: string | undefined): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(x);
}

export function stringifySafeWithFunctionReplacer(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(42, (_k: string, _v: unknown): unknown => undefined);
}

export function stringifySafeWithMaybeFunctionReplacer(
  replacer: ((k: string, v: unknown) => unknown) | null,
): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(42, replacer);
}

export function stringifyBigInt(b: bigint): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(b);
}

export function stringifyOpenObject(o: { a: number }): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(o);
}

// Closed<T> still allows callable values in structural subtyping, so it stays string | undefined.
export function stringifyClosedObject(o: Closed<{ a: number }>): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(o);
}

// Array subclasses can define toJSON(): undefined, so ReadonlyArray stays string | undefined.
export function stringifyArray(xs: ReadonlyArray<number>): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(xs);
}

export function stringifyUnsafeToJSONUndefined(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify({
    toJSON(): undefined {
      return undefined;
    },
  });
}

export function stringifyUnsafeToJSONUnknown(x: { toJSON(): unknown }): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(x);
}

export function stringifyUnsafeToJSONBadThis(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify({
    toJSON(this: { missing: number }): string {
      return "bad";
    },
  });
}
