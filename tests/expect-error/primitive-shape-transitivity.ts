// Soundness tests for per-primitive-kind transitivity and numeric-index
// primitive restrictions (#982 follow-up).

// 1. Transitivity: `{}` and primitive-inhabited shapes must not slip into
// index-signature targets that exclude those primitives (preventing laundering
// primitives into `object` / `in` / `never`).

function emptyToStringIndex(e: {}): { readonly [k: string]: unknown } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return e;
}

function emptyToSymbolIndex(e: {}): { readonly [k: symbol]: unknown } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return e;
}

function emptyToNumberIndex(e: {}): { readonly [k: number]: unknown } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return e;
}

function lengthToStringIndex(x: { readonly length: number }): {
  readonly [k: string]: unknown;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function toFixedToNumberIndex(x: { toFixed(d?: number): string }): {
  readonly [k: number]: unknown;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 2. Only `string` carries a numeric index signature; non-string primitives
// must not inhabit `{ readonly [k: number]: unknown }` (matches tsc --strict).

function numToNumberIndex(): { readonly [k: number]: unknown } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return 42;
}

function boolToNumberIndex(): { readonly [k: number]: unknown } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return true;
}

function bigToNumberIndex(): { readonly [k: number]: unknown } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return 1n;
}

function symToNumberIndex(): { readonly [k: number]: unknown } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return Symbol("s");
}

type WeirdNum = {
  readonly [k: number]: unknown;
  toFixed(d?: number): string;
};

function numToWeirdNum(): WeirdNum {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return 42;
}

// Intersection `(string | number) & { readonly [k: number]: unknown }` narrows
// to `string` because only `string` inhabits a numeric index signature.
function interUnionNumberIndex(
  x: (string | number) & { readonly [k: number]: unknown },
): string {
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
