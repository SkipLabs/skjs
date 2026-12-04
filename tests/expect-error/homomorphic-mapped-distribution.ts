// Homomorphic mapped types `{ [P in keyof T (as ...)?]: V }` where `T` is a
// bound type parameter must distribute over unions and pass unbranded
// primitives / null / undefined / void through unchanged (matching TypeScript).
// Currently SKJS only distributes pure tuple/array unions, so unions of
// objects, nullable objects, mixed unions, and primitives silently degrade
// (SkipLabs/skjs#76).

type MyPartial<T> = { [P in keyof T]?: T[P] };
type MyReadonly<T> = { readonly [P in keyof T]: T[P] };
type MyRequired<T> = { [P in keyof T]-?: T[P] };
type PrefixKeys<T> = { [P in keyof T as `k_${P & string}`]: T[P] };

// 1. Discriminated union of objects: currently collapses to `{ readonly kind: "a" | "b" }`,
//    silently dropping `x` and `y` and destroying the discriminated union.
type Event = { kind: "a"; x: number } | { kind: "b"; y: string };
type RoEvent = MyReadonly<Event>;

function testDiscriminatedUnion(e: RoEvent): number | string {
  __SKJS_show_expanded(e, '{ readonly kind: "a" | "b"; }');
  if (e.kind === "a") {
    // @skjs-expect-error Property 'x' does not exist on this type
    return e.x;
  } else {
    return e.kind;
  }
}

// 2. Disjoint union of interfaces: currently collapses to `{}` (`keyof (IfaceA | IfaceB)` = `never`).
interface IfaceA {
  a?: number;
}
interface IfaceB {
  b?: string;
}
type ReqIfaceUnion = MyRequired<IfaceA | IfaceB>;

function testInterfaceUnion(u: ReqIfaceUnion): void {
  __SKJS_show_expanded(u, "{}");
}

// 3. Object | null / undefined: currently collapses to `{}` (drops both `a` and `null`).
type PartialNullable = MyPartial<{ a: number } | null>;

function testNullableObject(x: PartialNullable): void {
  __SKJS_show_expanded(x, "{}");
}

// 4. Unbranded primitives / null / undefined / void: currently maps boxed
//    String/Number methods or collapses to `{}` instead of passing through unchanged.
type PartStr = MyPartial<string>;
type PartLit = MyPartial<"hello">;
type PartNull = MyPartial<null>;
type PartUndef = MyPartial<undefined>;
type PartVoid = MyPartial<void>;

function testUnitPrimitives(n: PartNull, u: PartUndef, v: PartVoid): void {
  __SKJS_show_expanded(n, "{}");
  __SKJS_show_expanded(u, "{}");
  __SKJS_show_expanded(v, "{}");
}

function testStringPrimitive(): PartStr {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "hello";
}

function testLiteralPrimitive(): PartLit {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "hello";
}

// 5. Mixed union (tuple | object | string | null): currently collapses to `{}`.
type RoMixed = MyReadonly<[number, string] | { a: boolean } | string | null>;

function testMixedUnion(m: RoMixed): void {
  __SKJS_show_expanded(m, "{}");
}

// 6. Intersection distributed over a union: `({ a: number } | { b: string }) & { c: boolean }`.
type PartInterUnion = MyPartial<
  ({ a: number } | { b: string }) & { c: boolean }
>;

function testInterUnion(x: PartInterUnion): void {
  __SKJS_show_expanded(x, "{ c?: boolean; }");
}

// 7. Homomorphic mapped type with `as` key remapping over a union and primitive.
type PrefUnion = PrefixKeys<{ a: number } | { b: string }>;
type PrefStr = PrefixKeys<string>;

function testAsClauseDistribution(u: PrefUnion, s: PrefStr): void {
  __SKJS_show_expanded(u, "{}");
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const okStr: PrefStr = "hi";
  void okStr;
  void s;
}

// 8. Non-homomorphic concrete `keyof (A | B)` must NOT distribute (stays `{}`).
type NonHomConcrete = {
  readonly [P in keyof ({ a: number } | { b: string })]: number;
};

function testNonHomomorphicConcrete(x: NonHomConcrete): void {
  __SKJS_show_expanded(x, "{}");
}

// 9. `MyPartial<unknown>` stays `{}` (and warns SKJS2090 at the keyof site).
type PartUnknown = MyPartial<unknown>;
function testUnknown(x: PartUnknown): void {
  __SKJS_show_expanded(x, "{}");
}
