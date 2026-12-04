// Regression test: `keyof unknown` (direct, aliased, union-with-unknown,
// `typeof` an `unknown` value, inside `Record` or mapped types) emits warning
// SKJS2090 while still evaluating to `never`.

type UnknownAlias = unknown;

// Direct, aliased, and union-subsumed `keyof unknown`
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
type DirectKeyofUnknown = keyof unknown;
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
type AliasedKeyofUnknown = keyof UnknownAlias;
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
type UnionKeyofUnknown = keyof (unknown | { a: number });

// Using an already-warned alias must NOT re-warn at use sites.
function useAliasedKeyof(k: DirectKeyofUnknown): never {
  return k;
}

// Calling a function whose parameter uses `keyof unknown` must warn once at
// the declaration, not duplicate at callers.
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
function takesKeyofUnknown(k: keyof unknown): never {
  return k;
}

function callsTakesKeyofUnknown(n: never): never {
  return takesKeyofUnknown(n);
}

// Class, interface, and overloaded declarations must also warn once at the
// declaration and not duplicate at callers or instantiations.
class ClassKeyofUnknown {
  // @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
  k?: keyof unknown;
  // @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
  m(k: keyof unknown): never {
    return k;
  }
}

interface InterfaceKeyofUnknown {
  // @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
  k: keyof unknown;
}

// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
function overloadedKeyofUnknown(k: keyof unknown): never;
function overloadedKeyofUnknown(k: string): string;
function overloadedKeyofUnknown(k: string): string {
  return k;
}

function usesClassInterfaceAndOverload(
  i: InterfaceKeyofUnknown,
  n: never,
): void {
  const c = new ClassKeyofUnknown();
  const _s: string = overloadedKeyofUnknown("a");
  void c.k;
  void c.m;
  void i.k;
  void n;
  void _s;
}

// `keyof typeof x` where `x: unknown`
function keyofTypeofUnknown(x: unknown, k: never): void {
  // @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
  const _k: keyof typeof x = k;
  void _k;
}

// `Record<keyof unknown, ...>` and `{ [P in keyof unknown]: ... }`
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
type RecordKeyofUnknown = Record<keyof unknown, number>;
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
type MappedKeyofUnknown = { [P in keyof unknown]: number };

function useRecordAndMapped(
  a: RecordKeyofUnknown,
  b: MappedKeyofUnknown,
): void {
  const _a: Record<never, number> = a;
  const _b: Record<never, number> = b;
  void _a;
  void _b;
}

// Non-warning cases: these also evaluate to `never` (or are abstract / `never`)
// but are NOT `keyof unknown` and must stay silent.
type KeysOf<T> = keyof T;
type KeyofEmptyObj = keyof {};
type KeyofDisjointUnion = keyof ({ a: number } | { b: string });
type KeyofNull = keyof null;
type KeyofUndefined = keyof undefined;
type KeyofVoid = keyof void;
type KeyofNever = keyof never;

function useNonWarningCases(
  a: KeysOf<{ x: number }>,
  b: KeyofEmptyObj,
  c: KeyofDisjointUnion,
  d: KeyofNull,
  e: KeyofUndefined,
  f: KeyofVoid,
  g: KeyofNever,
): void {
  const _a: "x" = a;
  const _b: never = b;
  const _c: never = c;
  const _d: never = d;
  const _e: never = e;
  const _f: never = f;
  const _g: string | number | symbol = g;
  void _a;
  void _b;
  void _c;
  void _d;
  void _e;
  void _f;
  void _g;
}
