// Regression test: indexing with `never` key (e.g. `keyof unknown`) (#1237).

function testIndexNeverRead(o: { a: number }, k: keyof unknown): never {
  return o[k];
}

function testIndexNeverOnNull(o: null, k: keyof unknown): never {
  // @skjs-expect-error Property access is not allowed on this type
  return o[k];
}

function testIndexNeverWrite(
  o: { a: number },
  k: keyof unknown,
  v: never,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  o[k] = 1;
  o[k] = v;
}
