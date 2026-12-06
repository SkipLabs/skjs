// Diagnostic precision for constructible targets and multi-branch object unions
// (follow-ups to #660 / #1186).

class Foo {
  readonly f: number = 1;
}

class Bar {
  readonly b: string = "x";
}

// A constructible target (`new () => Bar`) carries `call = CFunction()` solely
// because constructible implies [[Call]]. `STRecFieldsCall` reports the
// constructor signature the user actually wrote.
function missingCtorTarget(x: { readonly a: number }): new () => Bar {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly a: number; }'
  // @skjs-expect-error-line3 is not assignable to type 'new () => Bar'
  // @skjs-expect-error-line4 Missing constructor signature
  return x;
}

// Callable vs non-callable object unions.
function fnVsFnOrObj(x: () => number): (() => string) | { readonly a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '() => number'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly a: string; }'
  // @skjs-expect-error-line4 The field 'a' is missing
  // @skjs-expect-error-line5 Type 'number'
  // @skjs-expect-error-line6 is not assignable to type 'string'
  return x;
}

function objVsFnOrObj(x: {
  readonly a: number;
}): (() => string) | { readonly a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  // @skjs-expect-error-line4 Type '{ readonly a: number; }'
  // @skjs-expect-error-line5 is not assignable to type '() => string'
  // @skjs-expect-error-line6 Missing call signature
  return x;
}

// Constructible vs non-constructible / callable object unions.
function ctorVsCtorOrObj(
  x: new () => Foo,
): (new () => Bar) | { readonly a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'new () => Foo'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly a: string; }'
  // @skjs-expect-error-line4 The field 'a' is missing
  // @skjs-expect-error-line5 Type '{ readonly f: number; }'
  // @skjs-expect-error-line6 is not assignable to type '{ readonly b: string; }'
  // @skjs-expect-error-line7 The field 'b' is missing
  return x;
}

function objVsCtorOrObj(x: {
  readonly a: number;
}): (new () => Bar) | { readonly a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  // @skjs-expect-error-line4 Type '{ readonly a: number; }'
  // @skjs-expect-error-line5 is not assignable to type 'new () => Bar'
  // @skjs-expect-error-line6 Missing constructor signature
  return x;
}

function fnVsCtorOrFn(x: () => number): (new () => Bar) | (() => string) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  // @skjs-expect-error-line4 Type '() => number'
  // @skjs-expect-error-line5 is not assignable to type 'new () => Bar'
  // @skjs-expect-error-line6 Missing constructor signature
  return x;
}

function ctorVsCtorOrFn(x: new () => Foo): (new () => Bar) | (() => string) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'new () => Foo'
  // @skjs-expect-error-line3 is not assignable to type '() => string'
  // @skjs-expect-error-line4 Missing call signature
  // @skjs-expect-error-line5 Type '{ readonly f: number; }'
  // @skjs-expect-error-line6 is not assignable to type '{ readonly b: string; }'
  // @skjs-expect-error-line7 The field 'b' is missing
  return x;
}

// Fallback when no target branch matches the source's callability.
function objVsFnOrCtorFallback(x: {
  readonly a: number;
}): (() => string) | (new () => Bar) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly a: number; }'
  // @skjs-expect-error-line3 is not assignable to type '() => string'
  // @skjs-expect-error-line4 Missing call signature
  // @skjs-expect-error-line5 Type '{ readonly a: number; }'
  // @skjs-expect-error-line6 is not assignable to type 'new () => Bar'
  // @skjs-expect-error-line7 Missing constructor signature
  return x;
}

// Nominal class identity in object unions.
class Box<T> {
  readonly value: T;
  constructor(v: T) {
    this.value = v;
  }
}

class SubBox<T> extends Box<T> {
  readonly tag: string = "sub";
}

class Other {
  readonly other: string = "x";
}

function boxVsBoxOrOther(x: Box<number>): Box<string> | Other {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly value: number; }'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly other: string; }'
  // @skjs-expect-error-line4 The field 'other' is missing
  // @skjs-expect-error-line5 Type 'number'
  // @skjs-expect-error-line6 is not assignable to type 'string'
  return x;
}

function subBoxVsBoxOrOther(x: SubBox<number>): Box<string> | Other {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly tag: string; readonly value: number; }'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly other: string; }'
  // @skjs-expect-error-line4 The field 'other' is missing
  // @skjs-expect-error-line5 Type 'number'
  // @skjs-expect-error-line6 is not assignable to type 'string'
  return x;
}

function boxVsOtherOrStructural(
  x: Box<number>,
): Other | { readonly value: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  // @skjs-expect-error-line4 Type '{ readonly value: number; }'
  // @skjs-expect-error-line5 is not assignable to type '{ readonly other: string; }'
  // @skjs-expect-error-line6 The field 'other' is missing
  return x;
}

// A structural source must keep nominal class branches so the nominal-class
// explanation is never hidden when a user passes a plain object for a class.
function structuralVsClassOrIndex(x: {
  readonly other: string;
}): Other | { readonly [k: string]: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly other: string; }'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly other: string; }'
  // @skjs-expect-error-line4 Only an instance of class 'Other' (or a subclass) has this type; use 'new' or an interface for structural shapes
  // @skjs-expect-error-line5 Type '{ readonly other: string; }'
  // @skjs-expect-error-line6 is not assignable to type '{ readonly [k: string]: string; }'
  // @skjs-expect-error-line7 Missing index signature 'k' in source type
  return x;
}
