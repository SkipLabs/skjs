// Regression tests for issue #800: intersecting incompatible index or
// named/index slots must not produce a self-inconsistent slot (get = never,
// live set) that still satisfies mutable views or accepts writes.
//
// In SKJS, `NeverIdx & NumIdx` and `NumIdx & StrIdx` intersect getters to
// `never`. Because `Closed<T>` uses never-valued string/symbol indexes and
// subtyping consults raw `index.set`, a live setter on a bottom-getter slot
// would allow laundering the intersection into a mutable `{ [k: string]: number }`
// view and mutating it.

type NeverIdx = { [k: string]: never };
type NumIdx = { [k: string]: number };
type StrIdx = { [k: string]: string };
type Inter = NeverIdx & NumIdx;

// ============================================================================
// Incompatible index intersections collapse to never (#800)
// ============================================================================

function testNeverAndNumIndexUninhabited(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: Inter = {};
  const closed: Closed<{}> = {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const y: Inter = closed;
}

function testNumAndStrIndexUninhabited(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: NumIdx & StrIdx = {};
}

function testClosedAndNumIndexUninhabited(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: Closed<{ a: number }> & NumIdx = { a: 1 };
}

// ============================================================================
// Named field meeting an incompatible index signature (#800)
// ============================================================================

function testNamedFieldWithNeverIndexWrite(
  x: { a: number } & { [k: string]: never },
): void {
  // @skjs-expect-error Cannot access a property on type 'never'
  x.a = 1;
}

function testNamedFieldWithNeverIndexUninhabited(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const x: { a: number } & { [k: string]: never } = { a: 1 };
}

function testNamedFieldWithDisjointIndexWrite(
  x: { a: number } & { [k: string]: string },
): void {
  // @skjs-expect-error Cannot access a property on type 'never'
  x.a = 1;
}

// ============================================================================
// Direct access on collapsed intersection stays rejected
// ============================================================================

function testDirectWriteAndReadOnInterRejected(x: Inter): void {
  // @ts-expect-error Cannot access a property on type 'Inter'
  x.b = 1;
}

function testDirectReadOnInterRejected(x: Inter): void {
  // @skjs-expect-error Cannot access a property on type 'Inter'
  const r = x.b;
}

// ============================================================================
// Valid uses that must keep working
// ============================================================================

function testInterIntoReadonlyViewAccepted(x: Inter): void {
  const r: { readonly [k: string]: number } = x;
}

function testDisjointIndexIntoReadonlyViewAccepted(x: NumIdx & StrIdx): void {
  const r: { readonly [k: string]: number } = x;
}

function testWritableArrayIntersectedWithReadonlyStaysMutable(
  x: number[] & ReadonlyArray<unknown>,
): void {
  x.push(1);
}

function testCompatibleIndexIntersectionStaysWritable(
  x: { [k: string]: number } & { readonly [k: string]: unknown },
): void {
  const m: { [k: string]: number } = x;
  m.b = 1;
}
