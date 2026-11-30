// Regression test: private and `in`-phantom fields are excluded from keyof (#1237).

class WithPrivateKey {
  private secret: number = 42;
  public pub: string = "hi";
}

function testPrivateFieldExcludedFromKeyof(
  c: WithPrivateKey,
  k: keyof WithPrivateKey,
): string {
  const okPub: keyof WithPrivateKey = "pub";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const badPriv: keyof WithPrivateKey = "secret";
  return c[k];
}

function testPhantomFieldExcludedFromKeyof(obj: { a: number }): number {
  if ("b" in obj) {
    const okA: keyof typeof obj = "a";
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const badPhantom: keyof typeof obj = "b";
    const k: keyof typeof obj = "a";
    return obj[k];
  }
  return obj.a;
}
