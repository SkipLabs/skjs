///////////////////////////////////////////////////////////////////////////////
// Tests for always-true / always-false `instanceof` expressions
// (@typescript-eslint/no-unnecessary-condition)
///////////////////////////////////////////////////////////////////////////////

class Animal {
  name: string = "";
}

class Dog extends Animal {
  bark(): void {}
}

class Cat extends Animal {
  meow(): void {}
}

class Unrelated {
  x: number = 0;
}

interface Named {
  name: string;
}

class CustomMatcher {
  static [Symbol.hasInstance](_x: unknown): boolean {
    return true;
  }
}

// Always-true instanceof (currently NOT warned)

function testInstanceofSameClass(d: Dog): boolean {
  // PIN: currently not warned
  return d instanceof Dog;
}

function testInstanceofSuperclass(d: Dog): boolean {
  // PIN: currently not warned
  return d instanceof Animal;
}

function testInstanceofUnionOfSubclasses(x: Dog | Cat): boolean {
  // PIN: both Dog and Cat extend Animal, so always true
  return x instanceof Animal;
}

// Always-false instanceof (currently NOT warned)

function testInstanceofPrimitiveNumber(x: number): boolean {
  // PIN: primitives are never instanceof a standard class
  return x instanceof Dog;
}

function testInstanceofPrimitiveString(x: string): boolean {
  // PIN: currently not warned
  return x instanceof Animal;
}

function testInstanceofNullish(x: null | undefined): boolean {
  // PIN: currently not warned
  return x instanceof Dog;
}

function testInstanceofUnrelatedClass(x: Unrelated): boolean {
  // PIN: Unrelated and Dog share no inheritance relation
  return x instanceof Dog;
}

function testInstanceofSiblingClasses(x: Cat): boolean {
  // PIN: Cat and Dog are sibling subclasses of Animal
  return x instanceof Dog;
}

function testInstanceofPrimitiveOrUnrelated(x: number | Unrelated): boolean {
  // PIN: neither branch can be an instance of Dog
  return x instanceof Dog;
}

// Negative controls: must NOT warn

function testInstanceofDowncastNoWarn(a: Animal): boolean {
  return a instanceof Dog;
}

function testInstanceofUnionMaybeNoWarn(x: Dog | Cat): boolean {
  return x instanceof Dog;
}

function testInstanceofNullableClassNoWarn(x: Dog | null): boolean {
  return x instanceof Dog;
}

function testInstanceofUnknownNoWarn(x: unknown): boolean {
  return x instanceof Dog;
}

function testInstanceofGenericNoWarn<T>(x: T): boolean {
  return x instanceof Dog;
}

function testInstanceofStructuralInterfaceNoWarn(x: Named): boolean {
  return x instanceof Animal;
}

function testInstanceofCustomHasInstanceNoWarn(x: number): boolean {
  return x instanceof CustomMatcher;
}

function testInstanceofCustomHasInstanceSameClassNoWarn(
  x: CustomMatcher,
): boolean {
  return x instanceof CustomMatcher;
}
