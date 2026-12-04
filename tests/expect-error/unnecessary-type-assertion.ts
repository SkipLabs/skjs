// Pinning test for `@typescript-eslint/no-unnecessary-type-assertion`:
// `expr as T` where `expr` already has a type mutually assignable with `T`
// does not change the type of the expression and should emit a warning.

class Animal {
  kind: string = "animal";
}
class Dog extends Animal {
  bark(): void {}
}

type UserId = string & { readonly __brand: "UserId" };

// --- Currently missing `@typescript-eslint/no-unnecessary-type-assertion` warnings ---

function redundantPrimitive(x: number): number {
  return x as number;
}

function redundantUnion(x: string | null): string | null {
  return x as string | null;
}

function redundantNarrowed(x: string | number): string {
  if (typeof x === "string") {
    return x as string;
  }
  return "other";
}

function redundantArray(xs: number[]): number[] {
  return xs as number[];
}

function redundantObject(p: { x: number; y: number }): {
  x: number;
  y: number;
} {
  return p as { x: number; y: number };
}

function redundantClass(d: Dog): Dog {
  return d as Dog;
}

function redundantUnknown(u: unknown): unknown {
  return u as unknown;
}

function redundantGeneric<T>(x: T): T {
  return x as T;
}

function redundantBranded(id: UserId): UserId {
  return id as UserId;
}

function redundantGenericFn(fn: <T>(x: T) => T): <U>(y: U) => U {
  return fn as <U>(y: U) => U;
}

// --- Necessary / non-redundant assertions (must stay silent) ---

function literalWidening(): [string, number, boolean] {
  return ["hello" as string, 1 as number, true as boolean];
}

function unionWidening(x: number): number | null {
  return x as number | null;
}

function upcastClass(d: Dog): Animal {
  return d as Animal;
}

function readonlyWidening(xs: number[]): readonly number[] {
  return xs as readonly number[];
}

function emptyArrayContext(): number[] {
  return [] as number[];
}

function nonEmptyArrayContext(): number[] {
  return [1, 2] as number[];
}

function objectLiteralWidening(): { a: number } {
  return { a: 1 } as { a: number };
}

function addBrand(s: string): UserId {
  return s as UserId;
}

function neverWidening(x: never): number {
  return x as number;
}
