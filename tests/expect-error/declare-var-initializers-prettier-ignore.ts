// Ambient variable declarations (`declare const` / `declare let` / `declare var`)
// currently do not validate initializers at all, accepting annotated ambient
// initializers, `declare let`/`var` initializers (TS1039), and non-literal
// `declare const` initializers (TS1254).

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
// FIXME: should reject with TS1039 ("Initializers are not allowed in ambient contexts")
declare const annNum: number = 3;
// FIXME: should reject with TS1039
declare const annWrong: number = "oops";
// FIXME: should reject with TS1039
declare let letInit = 1;
// FIXME: should reject with TS1039
declare let letAnnInit: number = 1;
// FIXME: should reject with TS1039
declare var varInit = "hi";
// FIXME: should reject with TS1039
declare var varAnnInit: string = "hi";

// Disallowed: non-literal initializers on unannotated `declare const` (TS1254).
// FIXME: should reject with TS1254
declare const badPlus = +3;
// FIXME: should reject with TS1254
declare const badNull = null;
// FIXME: should reject with TS1254
declare const badUndef = undefined;
// FIXME: should reject with TS1254
declare const badObj = {};
// FIXME: should reject with TS1254
declare const badArr = [1];
// FIXME: should reject with TS1254
declare const badBinop = 1 + 2;
// FIXME: should reject with TS1254
declare const badRef = okNum;
// FIXME: should reject with TS1254
declare const badTplInterp = `a${1}`;
