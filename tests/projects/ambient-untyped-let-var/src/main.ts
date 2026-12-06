// Ambient `declare let` and `declare var` without a type annotation or
// initializer under `allowToplevelLetVar`.
// Currently reads allocate an unconstrained `FromUntypedVar` TVar (unsoundly
// assignable to concrete types and `never`), writes accept any type via
// `TType::top`, and `typeof` outside function bodies fails with "Cannot find name".

declare let L1;
declare let L2;
declare var V1;
declare const C1;

function readLetIntoNumber(): number {
  // FIXME: should reject assigning opaque ambient variable L1 to number
  return L1;
}

function readVarIntoNever(): never {
  // FIXME: should reject assigning opaque ambient variable V1 to never
  return V1;
}

function readAsUnknown(): unknown {
  return L1;
}

// FIXME: should resolve typeof L1 to L1's opaque symbolic type
// @skjs-expect-error Cannot find name 'L1'
type TypeOfL1 = typeof L1;

// FIXME: should resolve typeof V1 to V1's opaque symbolic type
// @skjs-expect-error Cannot find name 'V1'
function idV1(x: typeof V1): typeof V1 {
  return x;
}

function writeSelf(): void {
  L1 = L1;
  V1 = V1;
}

function writeConcreteToLet(): void {
  // FIXME: should reject assigning number to opaque ambient variable L1
  L1 = 42;
}

function writeConcreteToVar(): void {
  // FIXME: should reject assigning string to opaque ambient variable V1
  V1 = "hello";
}

function writeDistinctLet(): void {
  // FIXME: should reject assigning L2 to L1 (distinct opaque ambient variables)
  L1 = L2;
}

function writeConstToLet(): void {
  // FIXME: should reject assigning C1 to L1 (distinct opaque ambient bindings)
  L1 = C1;
}
