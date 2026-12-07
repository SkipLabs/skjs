// Tests for `var` hoisting annotation precedence, pre-declaration write
// diagnostics, and object-literal redeclarations (follow-up to
// SkipLabs/skjs#841).

// === 1. First declaration establishes type over later annotations ===

export function firstDeclTypeWinsOverLaterAnnotation(): void {
  var x = 1;
  // @skjs-expect-error Subsequent variable declarations must have the same type. Variable 'x' must be of type 'number', but here has type 'string'
  var x: string = "bad";
  void x;
}

export function firstBranchDeclTypeWinsOverElseAnnotation(cond: boolean): void {
  if (cond) {
    var x = 1;
  } else {
    // @skjs-expect-error Subsequent variable declarations must have the same type. Variable 'x' must be of type 'number', but here has type 'number | string'
    var x: number | string = "hi";
  }
}

// === 2. Pre-declaration write before first `var` declaration ===

export function preDeclBadWriteDiagnostics(): void {
  x = "bad";
  // @skjs-expect-error Type is not assignable to the variable's type
  var x = 1;
  void x;
}

export function preDeclValidWriteThenBadWrite(): void {
  x = 1;
  var x = 2;
  // @skjs-expect-error Type is not assignable to the variable's type
  x = "bad";
  void x;
}

// === 3. Object-literal `var` redeclarations ===

export function objectLiteralAcrossBranches(cond: boolean): { a: number } {
  if (cond) {
    var o = { a: 1 };
  } else {
    var o = { a: 2 };
  }
  return o;
}

export function objectLiteralWidenedMatchesAnnotation(): { a: number } {
  var o = { a: 1 };
  var o: { a: number } = { a: 2 };
  return o;
}

export function objectLiteralRedeclaredDifferentFieldType(): void {
  var o = { a: 1 };
  // @skjs-expect-error Subsequent variable declarations must have the same type. Variable 'o' must be of type '{ a: number; }', but here has type '{ a: string; }'
  var o = { a: "bad" };
  void o;
}

export function objectLiteralAsConstStillExact(): void {
  var o = { a: 1 } as const;
  // @skjs-expect-error Subsequent variable declarations must have the same type. Variable 'o' must be of type 'Closed<{ readonly a: 1; }>', but here has type 'Closed<{ readonly a: 2; }>'
  var o = { a: 2 } as const;
  void o;
}

export function objectLiteralRedeclarationStillSound(cond: boolean): { a: 1 } {
  if (cond) {
    var o = { a: 1 };
  } else {
    var o = { a: 2 };
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o;
}

export function arrayLiteralAcrossBranches(cond: boolean): number[] {
  if (cond) {
    var arr = [1, 2];
  } else {
    var arr = [3, 4, 5];
  }
  return arr;
}
