// Regression test: `indexedAccessFrom` (`T[K]`) checks `field.access`,
// rejecting unreadable `FAPhantom` fields (from `in` narrowing) and unions
// with incompatible private/public declarations (`(PrivA | PrivB)["x"]`,
// `(PrivA | { x: number })["x"]`) while preserving valid private accesses
// (`PrivA["x"]`, `(PrivA | SubA)["x"]`).

class PrivA {
  private x: number = 1;
}

class SubA extends PrivA {
  y: string = "";
}

class PrivB {
  private x: string = "hi";
}

function testPhantomIndexedAccess(obj: { a: number }): void {
  if ("b" in obj) {
    // @skjs-expect-error Property 'b' was confirmed present by `in` but its declaration is unknown — accessing it is unsafe (it could be private)
    const b: (typeof obj)["b"] = 123 as unknown;
    void b;
  }
}

// @skjs-expect-error Property 'x' does not exist on this type
function testUnionIncompatiblePrivates(v: (PrivA | PrivB)["x"]): void {
  const _check: number | string = v;
  void _check;
}

// @skjs-expect-error Property 'x' does not exist on this type
function testUnionPrivateAndPublic(v: (PrivA | { x: number })["x"]): void {
  const _check: number = v;
  void _check;
}

function testOpenUnionInNarrowingPhantom(
  u: { a: number } | { b: string },
): void {
  if ("b" in u) {
    // `{ a: number }` is open, so `"b" in u` synthesizes a phantom `b` on that branch.
    // @skjs-expect-error Property 'b' was confirmed present by `in` but its declaration is unknown — accessing it is unsafe (it could be private)
    const b: (typeof u)["b"] = "ok";
    void b;
  }
}

function testValidPrivateAndNarrowedIndexedAccess(
  a: PrivA["x"],
  sub: (PrivA | SubA)["x"],
  pub: ({ x: number } | { x: string })["x"],
  u: Closed<{ a: number }> | { b: string },
): void {
  const _a: number = a;
  const _sub: number = sub;
  const _pub: number | string = pub;
  if ("b" in u) {
    const b: (typeof u)["b"] = "ok";
    void b;
  }
  void _a;
  void _sub;
  void _pub;
}
