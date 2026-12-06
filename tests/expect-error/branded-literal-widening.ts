// Compound arithmetic (`+=`) on an open object field holding a branded
// primitive literal must NOT widen the field to `number & Brand` /
// `string & Brand`.
// Pinned before fix: widenOpenCompoundTarget widens the literal while
// keeping the phantom brand.

type One = 1 & { readonly __brand: "One" };
type AdminRole = "admin" & { readonly __brand: "Role" };

declare const one: One;
declare const adminRole: AdminRole;

function compoundAssignOnBrandedNumberField(): One {
  const b = { v: one };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  b.v += 1;
  // Pinned as rejected before fix because widenOpenCompoundTarget widened b.v
  // to `number & { readonly __brand: "One" }`.
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return b.v;
}

function compoundAssignOnBrandedStringField(): AdminRole {
  const b = { r: adminRole };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  b.r += "!";
  // Pinned as rejected before fix because widenOpenCompoundTarget widened b.r
  // to `string & { readonly __brand: "Role" }`.
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return b.r;
}

// Unbranded fresh literals must still widen under compound arithmetic.
function compoundAssignOnPlainLiteralField(): [number, string] {
  const b = { n: 1, s: "hi" };
  b.n += 2;
  b.s += "!";
  return [b.n, b.s];
}
