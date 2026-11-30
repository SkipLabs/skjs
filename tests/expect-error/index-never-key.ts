// Pinning test for indexing with `never` key (e.g. `keyof unknown`) (#1237).

function pinIndexNeverRead(o: { a: number }, k: keyof unknown): never {
  // BUG (#1237): indexing with `never` fails with TS2538 instead of returning `never`.
  // @skjs-expect-error This type cannot be used as an index
  return o[k];
}

function pinIndexNeverOnNull(o: null, k: keyof unknown): never {
  // BUG (#1237): fails with TS2538 instead of property-access-on-null error.
  // @skjs-expect-error This type cannot be used as an index
  return o[k];
}

function pinIndexNeverWrite(o: { a: number }, k: keyof unknown): void {
  // BUG (#1237): fails with TS2538 instead of checking rhs against `never`.
  // @skjs-expect-error This type cannot be used as an index
  o[k] = 1;
}
