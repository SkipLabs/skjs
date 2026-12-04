// Pinning test: `keyof unknown` (direct, aliased, union-with-unknown,
// `typeof` an `unknown` value, inside `Record` or mapped types) currently
// evaluates silently to `never` without emitting a warning.

type UnknownAlias = unknown;

// Direct, aliased, and union-subsumed `keyof unknown`
type DirectKeyofUnknown = keyof unknown;
type AliasedKeyofUnknown = keyof UnknownAlias;
type UnionKeyofUnknown = keyof (unknown | { a: number });

// Using an already-warned alias must NOT re-warn at use sites.
function useAliasedKeyof(k: DirectKeyofUnknown): never {
  return k;
}

// Calling a function whose parameter uses `keyof unknown` must warn once at
// the declaration, not duplicate at callers.
function takesKeyofUnknown(k: keyof unknown): never {
  return k;
}

function callsTakesKeyofUnknown(n: never): never {
  return takesKeyofUnknown(n);
}

// `keyof typeof x` where `x: unknown`
function keyofTypeofUnknown(x: unknown, k: never): void {
  const _k: keyof typeof x = k;
  void _k;
}

// `Record<keyof unknown, ...>` and `{ [P in keyof unknown]: ... }`
type RecordKeyofUnknown = Record<keyof unknown, number>;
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
