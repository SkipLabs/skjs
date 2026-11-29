// Interfaces are type-only: they have no value binding at runtime, so using
// an interface name as a value is rejected (tsc TS2693).

interface Local {
  a: number;
}

function newOnInterface(): Local {
  // @ts-expect-error 'Local' only refers to a type, but is being used as a value here
  return new Local();
}

function newOnInterfaceWithArgs(): Local {
  // @ts-expect-error 'Local' only refers to a type, but is being used as a value here
  // @skjs-expect-error This constructor expects no arguments
  return new Local(1);
}

function interfaceAsValue(): void {
  // @ts-expect-error 'Local' only refers to a type, but is being used as a value here
  const x = Local;
  const _y = x;
}

// @ts-expect-error 'Local' only refers to a type, but is being used as a value here
function typeofInterface(x: typeof Local): void {
  const _x = x;
}

class Dog {
  a: number = 1;
}

function instanceofInterface(x: Dog | Local): void {
  // @ts-expect-error 'Local' only refers to a type, but is being used as a value here
  if (x instanceof Local) {
    const _y = x;
  }
}

// Declaration merging: a value declaration with the same name provides the
// value binding, so value uses of the name are legal.
interface Merged {
  a: number;
}
declare const Merged: { new (x: number): Merged };

function newMerged(): Merged {
  return new Merged(1);
}

interface PropMerged {
  a: number;
}
declare const PropMerged: { x: number };

function mergedPropertyAccess(): number {
  return PropMerged.x;
}

function typeofMerged(v: typeof PropMerged): number {
  return v.x;
}

interface Unann {
  a: number;
}
declare const Unann = 3;

declare class UsesTypeofUnann {
  f: typeof Unann;
}

function readsUnannField(c: UsesTypeofUnann): number {
  return c.f;
}

function readsUnannFieldExact(c: UsesTypeofUnann): 3 {
  return c.f;
}

function readsUnannFieldWrong(c: UsesTypeofUnann): 4 {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return c.f;
}

type UnannAlias = typeof Unann;

function paramTypeofUnann(x: typeof Unann): 3 {
  return x;
}

function bothNamespacesUnann(i: Unann, v: typeof Unann): number {
  return i.a + v;
}

// Merged type alias + unannotated const
type MergedTypeUnann = { a: number };
const MergedTypeUnann = "ok";

type MergedTypeUnannAlias = typeof MergedTypeUnann;

class UsesMergedTypeUnann {
  t: MergedTypeUnann = { a: 1 };
  v: typeof MergedTypeUnann = "ok";
}

function paramMergedTypeUnann(x: typeof MergedTypeUnann): "ok" {
  return x;
}

// Standalone unannotated const with computed expression
const UnannSum = 1 + 2;

type UnannSumAlias = typeof UnannSum;

function paramUnannSum(x: typeof UnannSum): number {
  return x;
}

function paramUnannSumWrong(x: typeof UnannSum): string {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Unannotated const referencing another unannotated const
const UnannCopy = Unann;

type UnannCopyAlias = typeof UnannCopy;

function paramUnannCopyWrong(x: typeof UnannCopy): 4 {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Circular unannotated consts must be rejected without looping
// @ts-expect-error 'CircSelf' is referenced directly or indirectly in its own initializer
const CircSelf = CircSelf;
type CircSelfType = typeof CircSelf;

// @ts-expect-error 'CircB' is referenced directly or indirectly in its own initializer
const CircA = CircB;
// @ts-expect-error 'CircA' is referenced directly or indirectly in its own initializer
const CircB = CircA;
type CircAType = typeof CircA;

// @ts-expect-error 'CircCast' is referenced directly or indirectly in its own initializer
// @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
const CircCast = 3 as typeof CircCast;
type CircCastType = typeof CircCast;

// Unmerged interface in type alias typeof must still be rejected (TS2693)
// @ts-expect-error 'Local' only refers to a type, but is being used as a value here
type TypeofLocalAlias = typeof Local;

// @ts-expect-error Cannot extend an interface 'Local'. Did you mean 'implements'?
class Sub extends Local {
  b: number = 2;
}

function newSub(): Sub {
  return new Sub();
}
