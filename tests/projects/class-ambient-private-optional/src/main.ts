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

// Pre-fix soundness bug pinned below: Right(f2) in isSub_NamedFields does not
// check `f2.access`, so omitting a private optional field on a structural .d.ts
// class via a closed fresh `new Fake()`, an object literal, `Closed<...>`, or a
// public index signature is currently accepted.

function bypassViaFreshNew(): SecretBox {
  return new Fake();
}

function bypassViaObjectLiteral(): SecretBox {
  return { a: 1 };
}

function bypassViaClosed(x: Closed<{ readonly a: number }>): SecretBox {
  return x;
}

function bypassViaPublicIndex(x: {
  readonly a: number;
  readonly [k: string]: string;
}): SecretBox {
  return x;
}
