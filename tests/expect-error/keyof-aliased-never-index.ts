// Pinning test for aliased never-valued index signatures in keyof (#1237).

type MyNever = never;
type NeverInter = string & number;
type ClosedViaAlias = { a: number; [k: string]: MyNever };
type ClosedViaInter = { a: number; [k: string]: NeverInter };

function pinAliasedNeverIndexKeyof(): void {
  const okA: keyof ClosedViaAlias = "a";
  const okB: keyof ClosedViaInter = "a";
  // BUG (#1237): `idx.get.isBottom()` is syntactic, so `MyNever` and
  // `NeverInter` (unexpanded `TSInst` aliases) are not recognized as `never`
  // and widen `keyof` to `string | number`.
  const bogusStr: keyof ClosedViaAlias = "nope";
  const bogusNum: keyof ClosedViaAlias = 42;
  const bogusInter: keyof ClosedViaInter = "nope";
}
