import { SecretBox } from "./lib.js";

class Fake {
  readonly a: number = 1;
}

class RealSub extends SecretBox {
  readonly extra: boolean = true;
}

// Valid: real instances and subclasses carry SecretBox's private member.
function validDirect(): SecretBox {
  return new SecretBox();
}

function validSubclass(): SecretBox {
  return new RealSub();
}

// Omitting a private optional field on a structural .d.ts class must be
// rejected even when the source is closed (`new Fake()`, `{ a: 1 }`,
// `Closed<...>`) or has a compatible public index signature.

function bypassViaFreshNew(): SecretBox {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 The field 'secret' is missing
  return new Fake();
}

function bypassViaObjectLiteral(): SecretBox {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 The field 'secret' is missing
  return { a: 1 };
}

function bypassViaClosed(x: Closed<{ readonly a: number }>): SecretBox {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 The field 'secret' is missing
  return x;
}

function bypassViaPublicIndex(x: {
  readonly a: number;
  readonly [k: string]: string;
}): SecretBox {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 The field 'secret' is missing
  return x;
}
