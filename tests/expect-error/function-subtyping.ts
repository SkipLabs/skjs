// Comprehensive tests for function subtyping
// Tests parameter contravariance, return type covariance, optional parameters, etc.

// Type hierarchy for testing
type Animal = { name: string };
type Dog = { name: string; breed: string };
type Cat = { name: string; meow: () => void };

// RETURN TYPE COVARIANCE TESTS
// A function returning a more specific type is a subtype of one returning a more general type

// Test 1: Return type covariance - basic
function testReturnCovariance(): void {
  const returnsDog: () => Dog = () => ({ name: "Fido", breed: "Lab" });
  const acceptsAnimalReturner: () => Animal = returnsDog;
}

// Test 2: Return type covariance - with parameters
function testReturnCovarianceWithParams(): void {
  const returnsDog: (x: number) => Dog = (_x: number) => ({
    name: "Fido",
    breed: "Lab",
  });
  const acceptsAnimalReturner: (x: number) => Animal = returnsDog;
}

// Test 3: Return type contravariance fails (negative test)
function testReturnContravarianceFails(): void {
  const returnsAnimal: () => Animal = () => ({ name: "Generic" });
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const acceptsDogReturner: () => Dog = returnsAnimal;
}

// PARAMETER CONTRAVARIANCE TESTS
// A function accepting a more general type is a subtype of one accepting a more specific type

// Test 4: Parameter contravariance - basic
function testParamContravariance(): void {
  const acceptsAnimal: (a: Animal) => void = (_a: Animal) => {};
  const needsDogAcceptor: (d: Dog) => void = acceptsAnimal;
}

// Test 5: Parameter contravariance - multiple parameters
function testParamContravarianceMultiple(): void {
  const acceptsAnimals: (a: Animal, b: Animal) => void = (
    _a: Animal,
    _b: Animal,
  ) => {};
  const needsDogAcceptors: (a: Dog, b: Dog) => void = acceptsAnimals;
}

// Test 6: Parameter covariance fails (negative test)
function testParamCovarianceFails(): void {
  const acceptsDog: (d: Dog) => void = (_d: Dog) => {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '{ name: string; }'
  // @skjs-expect-error-line3 is not assignable to type '{ breed: string; name: string; }'
  // @skjs-expect-error-line4 The field 'breed' is missing
  // @skjs-expect-error-line5 Function parameter types are checked contravariantly: target parameter type 'Animal' must be assignable to source parameter type 'Dog'
  const needsAnimalAcceptor: (a: Animal) => void = acceptsDog;
}

// Test 7: Mixed variance - params contravariant, return covariant
function testMixedVariance(): void {
  const fn: (a: Animal) => Dog = (_a: Animal) => ({
    name: "Fido",
    breed: "Lab",
  });
  const target: (d: Dog) => Animal = fn;
}

// PARAMETER COUNT TESTS

// Test 8: Fewer parameters is subtype (extra params ignored)
function testFewerParamsIsSubtype(): void {
  const oneParam: (a: number) => void = (_a: number) => {};
  const acceptsTwoParams: (a: number, b: string) => void = oneParam;
}

// Test 9: More required params fails (negative test)
function testMoreRequiredParamsFails(): void {
  const twoParams: (a: number, b: string) => void = (
    _a: number,
    _b: string,
  ) => {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const acceptsOneParam: (a: number) => void = twoParams;
}

// OPTIONAL PARAMETER TESTS

// Test 10: Required param for optional fails (negative test)
function testRequiredForOptional(): void {
  const twoRequired: (a: number, b: string) => void = (
    _a: number,
    _b: string,
  ) => {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const targetOneRequiredOneOptional: (a: number, b?: string) => void =
    twoRequired;
}

// Test 11: Fewer params works with optional target params
function testFewerParamsWithOptional(): void {
  const oneParam: (a: number) => void = (_a: number) => {};
  const acceptsOptionalSecond: (a: number, b?: string) => void = oneParam;
}

// Test 12: Optional param for required works
function testOptionalForRequired(): void {
  const oneRequiredOneOptional: (a: number, b?: string) => void = (
    _a: number,
  ) => {};
  const acceptsTwoRequired: (a: number, b: string) => void =
    oneRequiredOneOptional;
}

// REST PARAMETER TESTS

// Test 13: Rest parameter compatibility
function withRestHelper(_a: number, ..._rest: string[]): void {}
function testRestParameter(): void {
  const acceptsRest: (a: number, ...rest: string[]) => void = withRestHelper;
}

// Test 14: Missing rest fails (negative test)
function noRestHelper(_a: number): void {}
function testMissingRestFails(): void {
  const acceptsRest: (a: number, ...rest: string[]) => void = noRestHelper;
}

// Test 15: Rest parameter type contravariance
function acceptsAnimalsHelper(..._animals: Animal[]): void {}
function testRestContravariance(): void {
  const needsDogs: (...dogs: Dog[]) => void = acceptsAnimalsHelper;
}

// VOID RETURN TYPE TESTS

// Test 16: Non-void to void should be allowed (TypeScript allows this)
function testNonVoidToVoid(): void {
  const returnsNumber: () => number = () => 42;
  // FIXME: Should allow assigning function returning T to function returning void (return value discarded)
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const acceptsVoid: () => void = returnsNumber;
}

// Test 16b: Non-void to void edge cases (pinned before fix)
type VoidAlias = void;

interface VoidMethodIface {
  run(): void;
}

// @skjs-expect-error This class incorrectly implements 'VoidMethodIface'
class NumberMethodImpl implements VoidMethodIface {
  run(): number {
    return 1;
  }
}

class VoidMethodBase {
  run(): void {}
}

// @skjs-expect-error This class incorrectly extends its base class
class NumberMethodSub extends VoidMethodBase {
  run(): number {
    return 1;
  }
}

interface CtorReturnsNum {
  new (): number;
}
interface CtorReturnsVoid {
  new (): void;
}

function testNonVoidToVoidEdgeCases(arr: number[], cn: CtorReturnsNum): void {
  const returnsNumber: () => number = () => 42;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const viaArrowExpr: () => void = () => 42;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const viaArrowBlock: () => void = () => {
    return 42;
  };
  const viaEmptyArrow: () => void = () => {};
  // @skjs-expect-error Argument is not assignable to the parameter's type
  arr.forEach((x: number) => x + 1);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const viaAlias: () => VoidAlias = returnsNumber;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const viaInter: () => void & void = returnsNumber;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const asyncToVoid: () => void = async () => 42;
  const genericId: <T>(x: T) => T = <T>(x: T) => x;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const genericVoid: <T>(x: T) => void = genericId;
  const takesVoidCb: (cb: () => void) => void = (_cb: () => void) => {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const takesNumCb: (cb: () => number) => void = takesVoidCb;
  const roObj: { readonly f: () => number } = { f: returnsNumber };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const roVoidObj: { readonly f: () => void } = roObj;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const cv: CtorReturnsVoid = cn;
}

// Test 16c: Non-void to void — cases that must STAY rejected
function explicitVoidDecl(): void {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return 1;
}

function testNonVoidToVoidRejected<T extends void>(
  returnsNumber: () => number,
  returnsPromiseNum: () => Promise<number>,
  mutObj: { f: () => number },
): void {
  // Explicit `: void` on the arrow itself rejects returning a non-void value
  const badArrowExpr = (): void =>
    // @skjs-expect-error Type of the callback's returned value is not assignable to the expected return type
    42;
  const badArrowBlock = (): void => {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return 42;
  };
  // Promise<number> is not assignable to Promise<void>
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badPromise: () => Promise<void> = returnsPromiseNum;
  // Union containing void is not pure void
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badVoidOrString: () => void | string = returnsNumber;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badVoidOrUndefined: () => void | undefined = returnsNumber;
  // Type parameter constrained to void is not concrete void
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badGenericTarget: () => T = returnsNumber;
  // Mutable object field stays invariant
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badMutObj: { f: () => void } = mutObj;
}

// Test 16d: Generic inference with void must not erase open return type variables
function wrapReturn<R>(cb: () => R): () => R {
  return cb;
}
function testGenericReturnInferenceWithVoid(): void {
  const returnsNumber: () => number = () => 42;
  const inferred = wrapReturn(returnsNumber);
  const n: number = inferred();
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const explicitVoid: () => void = wrapReturn<void>(returnsNumber);
}

// Test 17: Void to non-void fails (negative test)
function testVoidToNonVoidFails(): void {
  const returnsVoid: () => void = () => {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const acceptsNumber: () => number = returnsVoid;
}

// UNION TYPE TESTS

// Test 18: Specific type to union
function testSpecificToUnion(): void {
  const returnsNumber: () => number = () => 42;
  const acceptsUnion: () => number | string = returnsNumber;
}

// Test 19: Union to specific fails (negative test)
function testUnionToSpecificFails(): void {
  const returnsUnion: () => number | string = () => 42;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const acceptsNumber: () => number = returnsUnion;
}

// Test 20: Union param (contravariant)
function testUnionParam(): void {
  const acceptsUnion: (x: number | string) => void = (
    _x: number | string,
  ) => {};
  const needsNumber: (x: number) => void = acceptsUnion;
}

// BIVARIANCE AND EDGE CASES

// Test 21: Same function type
function testSameFunctionType(): void {
  const fn: (a: number) => string = (_a: number) => "hello";
  const same: (a: number) => string = fn;
}

// Test 22: Identity function
function testIdentityFunction(): void {
  const identity: (x: number) => number = (x: number) => x;
  const target: (x: number) => number = identity;
}

// Test 23: Function with no parameters
function testNoParameters(): void {
  const noParams: () => number = () => 42;
  const target: () => number = noParams;
}

// Test 24: Multiple variance checks together
function testMultipleVariance(): void {
  const fn: (a: Animal, b: Animal) => Dog = (_a: Animal, _b: Animal) => ({
    name: "Fido",
    breed: "Lab",
  });
  const target: (a: Dog, b: Cat) => Animal = fn;
}

// COMPLEX TYPE TESTS

// Test 25: Function type in object (covariance + contravariance)
function testFunctionInObject(): void {
  const obj1: { fn: (a: Animal) => Dog } = {
    fn: (_a: Animal) => ({ name: "Fido", breed: "Lab" }),
  };
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '{ name: string; }'
  // @skjs-expect-error-line3 is not assignable to type '{ breed: string; name: string; }'
  // @skjs-expect-error-line4 The field 'breed' is missing
  // @skjs-expect-error-line5 Function parameter types are checked contravariantly: target parameter type 'Animal' must be assignable to source parameter type 'Dog'
  // @skjs-expect-error-line6 This would not be an error if this field were readonly
  const obj2: { fn: (d: Dog) => Animal } = obj1;
}

// Test 26: Higher-order function (parameter contravariance in callback)
function testHigherOrderFunction(): void {
  const hof: (f: (a: Animal) => Dog) => number = (_f: (a: Animal) => Dog) => 42;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '{ name: string; }'
  // @skjs-expect-error-line3 is not assignable to type '{ breed: string; name: string; }'
  // @skjs-expect-error-line4 The field 'breed' is missing
  // @skjs-expect-error-line5 Function parameter types are checked contravariantly: target parameter type 'Animal' must be assignable to source parameter type 'Dog'
  const target: (f: (d: Dog) => Animal) => number = hof;
}

// Test 27: Callback parameter
function testCallbackParameter(): void {
  const takesCallback: (cb: (x: number) => void) => void = (
    _cb: (x: number) => void,
  ) => {};
  const target: (cb: (x: number) => void) => void = takesCallback;
}

// METHOD PARAMETER CONTRAVARIANCE TESTS
// TypeScript uses bivariant checking for method-syntax parameters,
// accepting both directions. SKJS correctly enforces contravariance.

interface WideHandler {
  handle(x: number | string): void;
}
interface NarrowHandler {
  handle(x: number): void;
}

// Test 28: Method parameter contravariance — covariant direction rejected
// NarrowHandler.handle accepts only number, but WideHandler.handle
// could be called with a string.
function testMethodContravariance(n: NarrowHandler): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type 'string'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  // @skjs-expect-error-line4 Function parameter types are checked contravariantly: target parameter type 'number | string' must be assignable to source parameter type 'number'
  const w: WideHandler = n;
}

// Test 29: Method parameter contravariance — contravariant direction accepted
function testMethodContravarianceSafe(w: WideHandler): void {
  const n: NarrowHandler = w;
}

// Test 30: Rest-parameter contravariance — the hint names the rest element
// type paired against the positional target parameter.
function testRestParamContravariance(): void {
  const sumNums: (...xs: number[]) => void = (..._xs: number[]) => {};
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type 'string'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  // @skjs-expect-error-line4 Function parameter types are checked contravariantly: target parameter type 'string' must be assignable to source parameter type 'number'
  const needsStrings: (a: string, b: string) => void = sumNums;
}
