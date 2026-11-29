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
  // FIXME: tsc accepts (Unann has a value binding); SKJS does not resolve an
  // unannotated const in this typeof position
  // @skjs-expect-error Cannot find name 'Unann'
  f: typeof Unann;
}

function readsUnannField(c: UsesTypeofUnann): number {
  return c.f;
}

function readsUnannFieldExact(c: UsesTypeofUnann): 3 {
  return c.f;
}

function readsUnannFieldWrong(c: UsesTypeofUnann): 4 {
  // FIXME: once typeof Unann resolves to 3, returning c.f as 4 must be rejected
  return c.f;
}

// FIXME: tsc accepts (type alias to typeof unannotated merged const)
// @skjs-expect-error Cannot find name 'Unann'
type UnannAlias = typeof Unann;

// FIXME: tsc accepts (parameter annotated with typeof unannotated merged const)
// @skjs-expect-error Cannot find name 'Unann'
function paramTypeofUnann(x: typeof Unann): 3 {
  return x;
}

// FIXME: tsc accepts (value vs type namespace separation for merged unannotated const)
// @skjs-expect-error Cannot find name 'Unann'
function bothNamespacesUnann(i: Unann, v: typeof Unann): number {
  return i.a + v;
}

// Merged type alias + unannotated const
type MergedTypeUnann = { a: number };
const MergedTypeUnann = "ok";

// FIXME: tsc accepts (type alias to typeof merged type + unannotated const)
// @skjs-expect-error Cannot find name 'MergedTypeUnann'
type MergedTypeUnannAlias = typeof MergedTypeUnann;

class UsesMergedTypeUnann {
  t: MergedTypeUnann = { a: 1 };
  // FIXME: tsc accepts (class field annotated with typeof merged type + unannotated const)
  // @skjs-expect-error Cannot find name 'MergedTypeUnann'
  v: typeof MergedTypeUnann = "ok";
}

// FIXME: tsc accepts (parameter annotated with typeof merged type + unannotated const)
// @skjs-expect-error Cannot find name 'MergedTypeUnann'
function paramMergedTypeUnann(x: typeof MergedTypeUnann): "ok" {
  return x;
}

// Standalone unannotated const with computed expression
const UnannSum = 1 + 2;

// FIXME: tsc accepts (typeof unannotated const initialized by non-literal expression)
// @skjs-expect-error Cannot find name 'UnannSum'
type UnannSumAlias = typeof UnannSum;

// FIXME: tsc accepts
// @skjs-expect-error Cannot find name 'UnannSum'
function paramUnannSum(x: typeof UnannSum): number {
  return x;
}

// Unannotated const referencing another unannotated const
const UnannCopy = Unann;

// FIXME: tsc accepts (typeof unannotated const initialized by another unannotated const)
// @skjs-expect-error Cannot find name 'UnannCopy'
type UnannCopyAlias = typeof UnannCopy;

// Circular unannotated consts must be rejected without looping
// @skjs-expect-error The type of a top-level constant must be a primitive type, not an object
const CircSelf = CircSelf;
// @skjs-expect-error Cannot find name 'CircSelf'
type CircSelfType = typeof CircSelf;

// @skjs-expect-error The type of a top-level constant must be a primitive type, not an object
const CircA = CircB;
// @skjs-expect-error The type of a top-level constant must be a primitive type, not an object
const CircB = CircA;
// @skjs-expect-error Cannot find name 'CircA'
type CircAType = typeof CircA;

const CircCast = 3 as typeof CircCast;
// @skjs-expect-error Cannot find name 'CircCast'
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
