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

// Always-true instanceof

function testInstanceofSameClass(d: Dog): boolean {
  // @skjs-expect-warning This condition is always true
  return d instanceof Dog;
}

function testInstanceofSuperclass(d: Dog): boolean {
  // @skjs-expect-warning This condition is always true
  return d instanceof Animal;
}

function testInstanceofUnionOfSubclasses(x: Dog | Cat): boolean {
  // Both Dog and Cat extend Animal, so always true
  // @skjs-expect-warning This condition is always true
  return x instanceof Animal;
}

// Always-false instanceof

function testInstanceofPrimitiveNumber(x: number): boolean {
  // Primitives are never instanceof a standard class
  // @skjs-expect-warning This condition is always false
  return x instanceof Dog;
}

function testInstanceofPrimitiveString(x: string): boolean {
  // @skjs-expect-warning This condition is always false
  return x instanceof Animal;
}

function testInstanceofNullish(x: null | undefined): boolean {
  // @skjs-expect-warning This condition is always false
  return x instanceof Dog;
}

function testInstanceofUnrelatedClass(x: Unrelated): boolean {
  // Unrelated and Dog share no inheritance relation
  // @skjs-expect-warning This condition is always false
  return x instanceof Dog;
}

function testInstanceofSiblingClasses(x: Cat): boolean {
  // Cat and Dog are sibling subclasses of Animal
  // @skjs-expect-warning This condition is always false
  return x instanceof Dog;
}

function testInstanceofPrimitiveOrUnrelated(x: number | Unrelated): boolean {
  // Neither branch can be an instance of Dog
  // @skjs-expect-warning This condition is always false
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
