// Ambient `declare let` and `declare var` without a type annotation or
// initializer under `allowToplevelLetVar` receive purely symbolic opaque types
// for reads, writes, and `typeof`.

declare let L1;
declare let L2;
declare var V1;
declare const C1;

function readLetIntoNumber(): number {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient variable "L1" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  return L1;
}

function readVarIntoNever(): never {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient variable "V1" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'never'
  return V1;
}

function readAsUnknown(): unknown {
  return L1;
}

type TypeOfL1 = typeof L1;

function idV1(x: typeof V1): typeof V1 {
  return x;
}

function readTypeOfL1(): TypeOfL1 {
  return L1;
}

function writeSelf(x: typeof L1, y: typeof V1): void {
  L1 = x;
  V1 = y;
}

function writeConcreteToLet(): void {
  // @skjs-expect-error Type is not assignable to the variable's type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'ambient variable "L1" without a type annotation'
  L1 = 42;
}

function writeConcreteToVar(): void {
  // @skjs-expect-error Type is not assignable to the variable's type
  // @skjs-expect-error-line2 Type 'string'
  // @skjs-expect-error-line3 is not assignable to type 'ambient variable "V1" without a type annotation'
  V1 = "hello";
}

function writeDistinctLet(): void {
  // @skjs-expect-error Type is not assignable to the variable's type
  // @skjs-expect-error-line2 Type 'ambient variable "L2" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'ambient variable "L1" without a type annotation'
  L1 = L2;
}

function writeConstToLet(): void {
  // @skjs-expect-error Type is not assignable to the variable's type
  // @skjs-expect-error-line2 Type 'ambient constant "C1" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'ambient variable "L1" without a type annotation'
  L1 = C1;
}

function rejectConcreteIntoTypeOfLet(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '1'
  // @skjs-expect-error-line3 is not assignable to type 'ambient variable "L1" without a type annotation'
  const x: typeof L1 = 1;
  const _x = x;
}

function rejectVarIntoLet(v: typeof V1): typeof L1 {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient variable "V1" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'ambient variable "L1" without a type annotation'
  return v;
}
