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
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  return x;
}

function objVsFnOrObj(x: {
  readonly a: number;
}): (() => string) | { readonly a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  return x;
}

// Constructible vs non-constructible / callable object unions.
function ctorVsCtorOrObj(
  x: new () => Foo,
): (new () => Bar) | { readonly a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly f: number; }'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly b: string; }'
  // @skjs-expect-error-line4 The field 'b' is missing
  return x;
}

function objVsCtorOrObj(x: {
  readonly a: number;
}): (new () => Bar) | { readonly a: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  return x;
}

function fnVsCtorOrFn(x: () => number): (new () => Bar) | (() => string) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  return x;
}

function ctorVsCtorOrFn(x: new () => Foo): (new () => Bar) | (() => string) {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly f: number; }'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly b: string; }'
  // @skjs-expect-error-line4 The field 'b' is missing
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
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  return x;
}

function subBoxVsBoxOrOther(x: SubBox<number>): Box<string> | Other {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  return x;
}

function boxVsOtherOrStructural(
  x: Box<number>,
): Other | { readonly value: string } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'string'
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

// Discriminated unions: string literal, object literal, enum member,
// type-aliased tag, boolean, null, multi-tag, and fallback cases.
type Shape =
  | { readonly kind: "circle"; readonly radius: number }
  | { readonly kind: "rect"; readonly width: number; readonly height: number }
  | { readonly kind: "point" };

function discTyped(x: {
  readonly kind: "circle";
  readonly radius: string;
}): Shape {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '"circle"'
  // @skjs-expect-error-line3 is not assignable to type '"point"'
  // @skjs-expect-error-line4 Value '"circle"' is missing
  // @skjs-expect-error-line5 Type '{ readonly kind: "circle"; readonly radius: string; }'
  // @skjs-expect-error-line6 is not assignable to type '{ readonly height: number; readonly kind: "rect"; readonly width: number; }'
  // @skjs-expect-error-line7 The field 'height' is missing
  // @skjs-expect-error-line8 Type 'string'
  // @skjs-expect-error-line9 is not assignable to type 'number'
  return x;
}

function discLiteral(): Shape {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '"circle" | "point"'
  // @skjs-expect-error-line3 is not assignable to type '"point"'
  // @skjs-expect-error-line4 Value '"circle"' is missing
  // @skjs-expect-error-line5 Type '{ kind: "circle"; radius: "oops"; }'
  // @skjs-expect-error-line6 is not assignable to type '{ readonly height: number; readonly kind: "rect"; readonly width: number; }'
  // @skjs-expect-error-line7 The field 'height' is missing
  // @skjs-expect-error-line8 Type '"oops"'
  // @skjs-expect-error-line9 is not assignable to type 'number'
  return { kind: "circle", radius: "oops" };
}

function discUnknownTag(x: {
  readonly kind: "unknown";
  readonly radius: number;
}): Shape {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '"unknown"'
  // @skjs-expect-error-line3 is not assignable to type '"point"'
  // @skjs-expect-error-line4 Value '"unknown"' is missing
  // @skjs-expect-error-line5 Type '{ readonly kind: "unknown"; readonly radius: number; }'
  // @skjs-expect-error-line6 is not assignable to type '{ readonly height: number; readonly kind: "rect"; readonly width: number; }'
  // @skjs-expect-error-line7 The field 'height' is missing
  // @skjs-expect-error-line8 Type '"unknown"'
  // @skjs-expect-error-line9 is not assignable to type '"circle"'
  // @skjs-expect-error-line10 Value '"unknown"' is missing
  return x;
}

enum EKind {
  Circle = "circle",
  Rect = "rect",
}

type EShape =
  | { readonly kind: EKind.Circle; readonly radius: number }
  | { readonly kind: EKind.Rect; readonly width: number };

function discEnum(x: {
  readonly kind: EKind.Circle;
  readonly radius: string;
}): EShape {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '"circle"'
  // @skjs-expect-error-line3 is not assignable to type '"rect"'
  // @skjs-expect-error-line4 Value '"circle"' is missing
  // @skjs-expect-error-line5 Type 'string'
  // @skjs-expect-error-line6 is not assignable to type 'number'
  return x;
}

type CircleTag = "circle";
type RectTag = "rect";
type AShape =
  | { readonly kind: CircleTag; readonly radius: number }
  | { readonly kind: RectTag; readonly width: number };

function discAlias(x: {
  readonly kind: CircleTag;
  readonly radius: string;
}): AShape {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '"circle"'
  // @skjs-expect-error-line3 is not assignable to type '"rect"'
  // @skjs-expect-error-line4 Value '"circle"' is missing
  // @skjs-expect-error-line5 Type 'string'
  // @skjs-expect-error-line6 is not assignable to type 'number'
  return x;
}

type Outcome =
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly error: string };

function discBool(x: { readonly ok: true; readonly value: string }): Outcome {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly ok: true; readonly value: string; }'
  // @skjs-expect-error-line3 is not assignable to type '{ readonly error: string; readonly ok: false; }'
  // @skjs-expect-error-line4 The field 'error' is missing
  // @skjs-expect-error-line5 Type 'string'
  // @skjs-expect-error-line6 is not assignable to type 'number'
  return x;
}

type ErrOrData =
  | { readonly error: null; readonly data: string }
  | { readonly error: string; readonly data: null };

function discNull(x: {
  readonly error: null;
  readonly data: number;
}): ErrOrData {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'number'
  // @skjs-expect-error-line3 is not assignable to type 'null'
  // @skjs-expect-error-line4 Type 'number'
  // @skjs-expect-error-line5 is not assignable to type 'string'
  return x;
}

type MultiTag =
  | { readonly a: 1; readonly b: 1; readonly v: number }
  | { readonly a: 1; readonly b: 2; readonly v: number }
  | { readonly a: 2; readonly b: 2; readonly v: number };

function discMultiTag(x: {
  readonly a: 1;
  readonly b: 2;
  readonly v: string;
}): MultiTag {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '1'
  // @skjs-expect-error-line3 is not assignable to type '2'
  // @skjs-expect-error-line4 Value '1' is missing
  // @skjs-expect-error-line5 Type 'string'
  // @skjs-expect-error-line6 is not assignable to type 'number'
  // @skjs-expect-error-line7 Type '2'
  // @skjs-expect-error-line8 is not assignable to type '1'
  // @skjs-expect-error-line9 Value '2' is missing
  return x;
}

type SymTag =
  | { readonly a: 1; readonly b: 2 }
  | { readonly a: 2; readonly b: 1 };

function discSymFallback(x: { readonly a: 1; readonly b: 1 }): SymTag {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '1'
  // @skjs-expect-error-line3 is not assignable to type '2'
  // @skjs-expect-error-line4 Value '1' is missing
  // @skjs-expect-error-line5 Type '1'
  // @skjs-expect-error-line6 is not assignable to type '2'
  // @skjs-expect-error-line7 Value '1' is missing
  return x;
}
