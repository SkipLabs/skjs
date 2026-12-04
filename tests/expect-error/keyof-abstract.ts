// Regression tests for abstract `keyof T` during generic type-alias validation
// and unbound `TVar` handling in detached probes (#1237).
// (No separate pinning commit for `KeysConstrained` because it previously
// crashed the test runner with `invariant(clause.vars.isEmpty())`.)

type Keys<T> = keyof T;
type KeysConstrained<T extends { a: number }> = keyof T;
type KeysConstrainedUnion<T extends { a: number }> = keyof (T | { a: number });
type MappedViaKeys<T> = { [P in Keys<T>]: number };
type RecordViaKeys<T> = Record<Keys<T>, number>;

function testConstrainedGenericKeyof(): void {
  const ok1: KeysConstrained<{ a: number; b: string }> = "a";
  const ok2: KeysConstrained<{ a: number; b: string }> = "b";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: KeysConstrained<{ a: number; b: string }> = "c";

  const okUnion: KeysConstrainedUnion<{ a: number; b: string }> = "a";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badUnion: KeysConstrainedUnion<{ a: number; b: string }> = "b";
}

function testIndirectMappedKeyof(): void {
  const okMapped: MappedViaKeys<{ a: string; b: boolean }> = { a: 1, b: 2 };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badMapped: MappedViaKeys<{ a: string; b: boolean }> = { a: 1 };

  const okRec: RecordViaKeys<{ a: string; b: boolean }> = { a: 1, b: 2 };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badRec: RecordViaKeys<{ a: string; b: boolean }> = { a: 1 };
}
