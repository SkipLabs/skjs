// Pinning tests for per-primitive-kind transitivity and numeric-index
// primitive restrictions (#982 follow-up).

// 1. Transitivity holes: `{}` and primitive-inhabited shapes currently slip
// into index-signature targets via `isSub_IndexPair(None(), Some(unknown))`
// (`Top <: unknown`), even though those targets exclude primitives and are
// assignable to `object` (laundering primitives into `object` / `in` / `never`).

function emptyToStringIndex(e: {}): { readonly [k: string]: unknown } {
  return e;
}

function emptyToSymbolIndex(e: {}): { readonly [k: symbol]: unknown } {
  return e;
}

function emptyToNumberIndex(e: {}): { readonly [k: number]: unknown } {
  return e;
}

function lengthToStringIndex(x: { readonly length: number }): {
  readonly [k: string]: unknown;
} {
  return x;
}

function toFixedToNumberIndex(x: { toFixed(d?: number): string }): {
  readonly [k: number]: unknown;
} {
  return x;
}

// 2. Non-string primitives currently inhabit `{ readonly [k: number]: unknown }`
// (only `string` carries a numeric index signature).

function numToNumberIndex(): { readonly [k: number]: unknown } {
  return 42;
}

function boolToNumberIndex(): { readonly [k: number]: unknown } {
  return true;
}

function bigToNumberIndex(): { readonly [k: number]: unknown } {
  return 1n;
}

function symToNumberIndex(): { readonly [k: number]: unknown } {
  return Symbol("s");
}

type WeirdNum = {
  readonly [k: number]: unknown;
  toFixed(d?: number): string;
};

function numToWeirdNum(): WeirdNum {
  return 42;
}

// Intersection `(string | number) & { readonly [k: number]: unknown }`:
// currently retains `number` instead of narrowing to `string`.
function interUnionNumberIndex(
  x: (string | number) & { readonly [k: number]: unknown },
): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 3. Preservation: valid subtyping that must remain accepted.
function strToNumberIndex(): { readonly [k: number]: unknown } {
  return "hello";
}

function strToArrayLike(): {
  readonly length: number;
  readonly [k: number]: string | undefined;
} {
  return "hello";
}

function arrayLikeToNumberIndex(x: {
  readonly length: number;
  readonly [k: number]: string | undefined;
}): { readonly [k: number]: unknown } {
  return x;
}

function nonPrimToStringIndex(x: { readonly x: number }): {
  readonly [k: string]: unknown;
} {
  return x;
}

function objectToStringIndex(o: object): { readonly [k: string]: unknown } {
  return o;
}

function stringIndexToObject(r: { readonly [k: string]: unknown }): object {
  return r;
}

function weirdNumToObject(w: WeirdNum): object {
  return w;
}
