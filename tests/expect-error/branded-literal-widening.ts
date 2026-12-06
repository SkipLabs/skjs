// Compound arithmetic (`+=`) on an open object field holding a branded
// primitive literal must NOT widen the field to `number & Brand` /
// `string & Brand`.

type One = 1 & { readonly __brand: "One" };
type AdminRole = "admin" & { readonly __brand: "Role" };

declare const one: One;
declare const adminRole: AdminRole;

function compoundAssignOnBrandedNumberField(): One {
  const b = { v: one };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  b.v += 1;
  return b.v;
}

function compoundAssignOnBrandedStringField(): AdminRole {
  const b = { r: adminRole };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  b.r += "!";
  return b.r;
}

// Unbranded fresh literals still widen under compound arithmetic.
function compoundAssignOnPlainLiteralField(): [number, string] {
  const b = { n: 1, s: "hi" };
  b.n += 2;
  b.s += "!";
  return [b.n, b.s];
}
