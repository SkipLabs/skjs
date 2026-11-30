// Pinning test for private and `in`-phantom fields leaking into keyof (#1237).

class WithPrivateKey {
  private secret: number = 42;
  public pub: string = "hi";
}

function pinPrivateFieldInKeyof(
  c: WithPrivateKey,
  // BUG (#1237): because `"secret"` leaks into `keyof WithPrivateKey`, `c[k]`
  // reports a private-access error at `k`'s type and widens the result to `number | string`.
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'WithPrivateKey'
  k: keyof WithPrivateKey,
): string {
  const okPub: keyof WithPrivateKey = "pub";
  // BUG (#1237): `keyof WithPrivateKey` includes private field `"secret"`.
  const badPriv: keyof WithPrivateKey = "secret";
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return c[k];
}

function pinPhantomFieldInKeyof(obj: { a: number }): number {
  if ("b" in obj) {
    const okA: keyof typeof obj = "a";
    // BUG (#1237): `"b" in obj` synthesizes an unreadable FAPhantom field `"b"`
    // that currently leaks into `keyof typeof obj`.
    const badPhantom: keyof typeof obj = "b";
    // @skjs-expect-error Property 'b' was confirmed present by `in` but its declaration is unknown — accessing it is unsafe (it could be private)
    const k: keyof typeof obj = "a";
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return obj[k];
  }
  return obj.a;
}
