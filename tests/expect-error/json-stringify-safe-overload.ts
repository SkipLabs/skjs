// Tests for the safe-domain JSON.stringify overload that returns `string`
// (instead of `string | undefined`) when the runtime result is guaranteed to
// be a string.

// --- Safe-domain inputs (guaranteed to return `string` at runtime) ---

export function stringifyString(): string {
  return JSON.stringify("hello");
}

export function stringifyNumber(n: number): string {
  return JSON.stringify(n);
}

export function stringifyBoolean(b: boolean): string {
  return JSON.stringify(b);
}

export function stringifyNull(): string {
  return JSON.stringify(null);
}

export function stringifySafeUnion(
  v: string | number | boolean | null,
): string {
  return JSON.stringify(v);
}

export function stringifySafeWithNullAndSpace(): string {
  return JSON.stringify(42, null, 2);
}

export function stringifySafeWithArrayReplacer(): string {
  return JSON.stringify("ok", ["a", 0], "  ");
}

export function stringifySafeWithUndefinedReplacer(): string {
  return JSON.stringify(true, undefined, undefined);
}

export function stringifyDate(d: Date): string {
  return JSON.stringify(d);
}

class SafeSerializable {
  readonly id: number = 1;
  toJSON(): string {
    return "safe";
  }
}

export function stringifyCustomToJSONClass(x: SafeSerializable): string {
  return JSON.stringify(x);
}

export function stringifyCustomToJSONLiteral(): string {
  return JSON.stringify({
    toJSON(key: string): number {
      return key.length;
    },
  });
}

export function stringifyCustomToJSONArrow(): string {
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

// --- Safe non-callable closed objects and fresh array literals (#1227) ---

export function stringifyPlainObjectLiteral(): string {
  return JSON.stringify({ a: 1, b: "ok" });
}

export function stringifyEmptyObjectLiteral(): string {
  return JSON.stringify({});
}

export function stringifyObjectLiteralBinding(): string {
  const obj = { a: 1 };
  return JSON.stringify(obj);
}

export function stringifyObjectWithUnserializableFieldValues(): string {
  // In JS, JSON.stringify({ a: undefined, f: () => 1, s: Symbol() }) === "{}" (still a string).
  return JSON.stringify({ a: undefined, f: (): number => 1, s: Symbol() });
}

export function stringifyObjectOrNullUnion(flag: boolean): string {
  return JSON.stringify(flag ? { a: 1 } : null);
}

export function stringifyPlainObjectWithArrayReplacer(): string {
  return JSON.stringify({ a: 1 }, ["a"], 2);
}

export function stringifyFreshAssignedObject(): string {
  return JSON.stringify(Object.assign({}, { a: 1 }));
}

class PlainPoint {
  x: number = 1;
  y: number = 2;
}

export function stringifyClosedClassInstance(p: Closed<PlainPoint>): string {
  return JSON.stringify(p);
}

export function stringifyFreshArrayLiteral(): string {
  return JSON.stringify([1, 2, 3]);
}

export function stringifyEmptyArrayLiteral(): string {
  return JSON.stringify([]);
}

export function stringifyFreshArrayWithUnserializableElements(): string {
  // In JS, JSON.stringify([undefined, () => 1, Symbol()]) === "[null,null,null]" (still a string).
  return JSON.stringify([undefined, (): number => 1, Symbol()]);
}

export function stringifyFreshArrayWithSpace(): string {
  return JSON.stringify([1, 2], null, 2);
}

export function stringifyAliasedPlainObject(): string {
  const s = JSON.stringify;
  return s({ a: 1 });
}

export function stringifyAliasedFreshArray(): string {
  const s = JSON.stringify;
  return s([1, 2]);
}

// --- Additional unsafe cases that must stay `string | undefined` ---

export function stringifyOpenSpreadObject(open: { a: number }): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify({ ...open });
}

export function stringifyObjectWithProtoToJSON(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify({
    __proto__: {
      toJSON(): undefined {
        return undefined;
      },
    },
  });
}

export function stringifyCallableClosedObject(): string {
  const fn = Object.assign((x: number): number => x, { a: 1 });
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(fn);
}

export function stringifyPlainObjectWithFunctionReplacer(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify({ a: 1 }, (_k: string, _v: unknown): unknown => {
    return undefined;
  });
}

export function stringifyFreshArrayWithFunctionReplacer(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify([1, 2], (_k: string, _v: unknown): unknown => {
    return undefined;
  });
}

export function stringifyIndexedObjectLiteral(): string {
  const obj = { a: 1 };
  const m: { [k: string]: number } = obj;
  m["b"] = 2;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(obj);
}

class PrivateToJson {
  private toJSON(): undefined {
    return undefined;
  }
}

export function stringifyClosedClassWithPrivateToJSON(
  p: Closed<PrivateToJson>,
): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return JSON.stringify(p);
}

// --- Direct composition tests for SKJS_ClosedObject & SKJS_NonCallable ---

export function closedObjectAcceptsClosed(
  c: Closed<{ a: number }>,
): SKJS_ClosedObject {
  const _lit: SKJS_ClosedObject = { a: 1, b: "ok" };
  return c;
}

export function closedObjectRejectsOpen(o: { a: number }): SKJS_ClosedObject {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o;
}

export function nonCallableAcceptsPlain(): SKJS_NonCallable {
  const _p: SKJS_NonCallable = new PlainPoint();
  return { a: 1 };
}

export function nonCallableRejectsClosedUnknownCall(
  c: Closed<{ a: number }>,
): SKJS_NonCallable {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return c;
}

export function nonCallableRejectsFunction(): SKJS_NonCallable {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return (): number => 1;
}

export function nonCallableRejectsPrimitive(): SKJS_NonCallable {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return 42;
}

export function closedObjectRejectsPrimitive(): SKJS_ClosedObject {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return 42;
}

type NoSecretClosedPlain = SKJS_ClosedObject &
  SKJS_NonCallable & { readonly secret?: never };

export function composedAcceptsPlain(): NoSecretClosedPlain {
  return { a: 1 };
}

export function composedRejectsForbiddenKey(): NoSecretClosedPlain {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { secret: 1 };
}

export function nonCallableAndCallableIsNever(
  x: SKJS_NonCallable & (() => void),
): never {
  return x;
}
