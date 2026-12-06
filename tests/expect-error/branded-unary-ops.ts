// Unary numeric operators (-, ~, +) must strip phantom brands (follow-up to #630).

type PositiveNum = number & { readonly __brand: "Positive" };
type PositiveBig = bigint & { readonly __brand: "PositiveBig" };

declare const pos: PositiveNum;
declare const posBig: PositiveBig;

function unaryMinusStripsBrand(): PositiveNum {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return -pos;
}

function unaryTildeStripsBrand(): PositiveNum {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return ~pos;
}

function unaryPlusStripsBrand(): PositiveNum {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return +pos;
}

function unaryMinusBigIntStripsBrand(): PositiveBig {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return -posBig;
}

function unaryTildeBigIntStripsBrand(): PositiveBig {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return ~posBig;
}

// Plain `number` / `bigint` results are accepted.
function unaryResultsArePlainPrimitives(): [
  number,
  number,
  number,
  bigint,
  bigint,
] {
  return [-pos, ~pos, +pos, -posBig, ~posBig];
}
