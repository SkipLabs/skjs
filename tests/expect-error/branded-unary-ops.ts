// Unary numeric operators (-, ~, +) must strip phantom brands (follow-up to #630).
// Pinned before fix: NumericUnaryOperator preserves clause.brands via mapSTypes,
// allowing e.g. `-pos` to keep type `PositiveNum`.

type PositiveNum = number & { readonly __brand: "Positive" };
type PositiveBig = bigint & { readonly __brand: "PositiveBig" };

declare const pos: PositiveNum;
declare const posBig: PositiveBig;

// Pinned as accepted before fix; should be rejected (`number` </: `PositiveNum`).
function unaryMinusPreservesBrand(): PositiveNum {
  return -pos;
}

function unaryTildePreservesBrand(): PositiveNum {
  return ~pos;
}

function unaryPlusPreservesBrand(): PositiveNum {
  return +pos;
}

function unaryMinusBigIntPreservesBrand(): PositiveBig {
  return -posBig;
}

function unaryTildeBigIntPreservesBrand(): PositiveBig {
  return ~posBig;
}

// Plain `number` / `bigint` results must still be accepted.
function unaryResultsArePlainPrimitives(): [
  number,
  number,
  number,
  bigint,
  bigint,
] {
  return [-pos, ~pos, +pos, -posBig, ~posBig];
}
