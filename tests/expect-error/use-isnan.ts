// Test for `use-isnan`: comparing against `NaN` / `Number.NaN` in equality,
// relational, and `switch` statements always produces a fixed result
// (`NaN !== NaN` in IEEE 754) and warns to use `Number.isNaN`.

declare const NaN: number;

// --- Comparisons against `NaN` / `Number.NaN` ---

function eqNumberNaN(x: number): boolean {
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  return x === Number.NaN;
}

function neqNumberNaN(x: number): boolean {
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  return Number.NaN !== x;
}

function eqGlobalNaN(x: number): boolean {
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  return x === NaN;
}

function eqBracketNaN(x: number): boolean {
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  return x === Number["NaN"];
}

function selfNaN(): boolean {
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  return Number.NaN === Number.NaN;
}

function sloppyEqNaN(x: number): boolean {
  // @skjs-expect-warning Unexpected '=='; use '===' instead (loose equality coerces its operands)
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  return x == Number.NaN;
}

function sloppyNeqNaN(x: number): boolean {
  // @skjs-expect-warning Unexpected '!='; use '!==' instead (loose inequality coerces its operands)
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  return NaN != x;
}

function relationalNaN(x: number): boolean {
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  const lt = x < Number.NaN;
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  const lte = x <= NaN;
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  const gt = x > Number.NaN;
  // @skjs-expect-warning Use the 'Number.isNaN' function to compare with 'NaN'
  const gte = x >= NaN;
  return lt || lte || gt || gte;
}

function switchDiscriminantNaN(): number {
  // @skjs-expect-warning 'switch (NaN)' can never match a case clause. Use 'Number.isNaN' instead.
  switch (Number.NaN) {
    case 1:
      return 1;
    default:
      return 0;
  }
}

function switchCaseNaN(x: number): number {
  switch (x) {
    // @skjs-expect-warning 'case NaN' can never match. Use 'Number.isNaN' instead.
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
