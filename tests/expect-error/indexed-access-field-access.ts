// Pinning test: `indexedAccessFrom` (`T[K]`) currently ignores `field.access`,
// letting unreadable `FAPhantom` fields (from `in` narrowing) and unions with
// incompatible private/public declarations (`(PrivA | PrivB)["x"]`,
// `(PrivA | { x: number })["x"]`) succeed silently instead of reporting errors.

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
    // Currently silently returns `unknown` instead of rejecting unsafe phantom access.
    const b: (typeof obj)["b"] = 123 as unknown;
    void b;
  }
}

function testUnionIncompatiblePrivates(v: (PrivA | PrivB)["x"]): void {
  // Currently silently returns `number | string` instead of rejecting TS2339.
  const _check: number | string = v;
  void _check;
}

function testUnionPrivateAndPublic(v: (PrivA | { x: number })["x"]): void {
  // Currently silently returns `number` instead of rejecting TS2339.
  const _check: number = v;
  void _check;
}

function testValidPrivateAndNarrowedIndexedAccess(
  a: PrivA["x"],
  sub: (PrivA | SubA)["x"],
  pub: ({ x: number } | { x: string })["x"],
  u: { a: number } | { b: string },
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
