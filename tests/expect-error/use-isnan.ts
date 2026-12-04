// Pinning test for `use-isnan`: comparing against `NaN` / `Number.NaN` in
// equality, relational, and `switch` statements always produces a fixed
// result (`NaN !== NaN` in IEEE 754) and should warn to use `Number.isNaN`.

declare const NaN: number;

// --- Currently missing `use-isnan` warnings ---

function eqNumberNaN(x: number): boolean {
  return x === Number.NaN;
}

function neqNumberNaN(x: number): boolean {
  return Number.NaN !== x;
}

function eqGlobalNaN(x: number): boolean {
  return x === NaN;
}

function eqBracketNaN(x: number): boolean {
  return x === Number["NaN"];
}

function selfNaN(): boolean {
  return Number.NaN === Number.NaN;
}

function sloppyEqNaN(x: number): boolean {
  // @skjs-expect-warning Unexpected '=='; use '===' instead (loose equality coerces its operands)
  return x == Number.NaN;
}

function sloppyNeqNaN(x: number): boolean {
  // @skjs-expect-warning Unexpected '!='; use '!==' instead (loose inequality coerces its operands)
  return NaN != x;
}

function relationalNaN(x: number): boolean {
  return x < Number.NaN || x <= NaN || x > Number.NaN || x >= NaN;
}

function switchDiscriminantNaN(): number {
  switch (Number.NaN) {
    case 1:
      return 1;
    default:
      return 0;
  }
}

function switchCaseNaN(x: number): number {
  switch (x) {
    case NaN:
      return 1;
    default:
      return 0;
  }
}

// --- Valid / negative controls (must stay silent) ---

function properIsNaN(x: number): boolean {
  return Number.isNaN(x);
}

function nonComparisonNaN(): number {
  const n = Number.NaN;
  return n;
}

function shadowedLocalNaN(x: number): boolean {
  const NaN = 42;
  return x === NaN;
}

function shadowedLocalNumber(x: number): boolean {
  const Number = { NaN: 42 };
  return x === Number.NaN;
}

function shadowedCaseNaN(x: number): number {
  const NaN = 42;
  switch (x) {
    case NaN:
      return 1;
    default:
      return 0;
  }
}
