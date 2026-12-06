// Ambient variable declarations (`declare const` / `declare let` / `declare var`)
// reject disallowed initializers, matching tsc:
// - TS1039 for any initializer on `declare let`/`var` or a type-annotated
//   `declare const`
// - TS1254 for a non-literal initializer on an unannotated `declare const`

enum E {
  A = 1,
  B = "b",
}

// Valid unannotated ambient `const` literal initializers.
declare const okNum = 3;
declare const okNeg = -3;
declare const okStr = "hi";
declare const okTpl = `hi`;
declare const okBig = 1n;
declare const okNegBig = -1n;
declare const okBoolT = true;
declare const okBoolF = false;
declare const okEnumNum = E.A;
declare const okEnumStr = E.B;

// Disallowed: initializers on annotated ambient bindings or `declare let`/`var` (TS1039).
// @ts-expect-error Initializers are not allowed in ambient contexts
declare const annNum: number = 3;
// @ts-expect-error Initializers are not allowed in ambient contexts
declare const annWrong: number = "oops";
// @ts-expect-error Initializers are not allowed in ambient contexts
declare let letInit = 1;
// @ts-expect-error Initializers are not allowed in ambient contexts
declare let letAnnInit: number = 1;
// @ts-expect-error Initializers are not allowed in ambient contexts
declare var varInit = "hi";
// @ts-expect-error Initializers are not allowed in ambient contexts
declare var varAnnInit: string = "hi";

// Disallowed: non-literal initializers on unannotated `declare const` (TS1254).
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badPlus = +3;
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badNull = null;
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badUndef = undefined;
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badObj = {};
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badArr = [1];
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badBinop = 1 + 2;
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badRef = okNum;
// @ts-expect-error A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference
declare const badTplInterp = `a${1}`;
