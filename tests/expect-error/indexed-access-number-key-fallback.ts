// `T[number]` falls back to the string index when there is no number index
// (JS coerces a number key to a string for property lookup), and unions in
// numeric-named fields when an index is present. A plain object with only
// numeric-named fields and no index signature has no matching index for
// `number` (matching `tsc` TS2537; open objects may hold arbitrary other keys).

type NumericNamedFields = { 0: string; 1: boolean };
// @ts-expect-error This type has no matching index signature for type 'number'
type NumericNamedFieldsElem = NumericNamedFields[number];

type StringIndexOnly = { [key: string]: number };
type StringIndexOnlyElem = StringIndexOnly[number];

type NumericNamedWithIndex = { 0: string; [key: number]: boolean };
type NumericNamedWithIndexElem = NumericNamedWithIndex[number];

function checkIndexedFallbacks(
  a: StringIndexOnlyElem,
  b: NumericNamedWithIndexElem,
): void {
  const n: number = a;
  const sb: string | boolean = b;
  void n;
  void sb;
}
