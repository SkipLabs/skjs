// Regression test: aliased never-valued index signatures contribute no keys to keyof (#1237).

type MyNever = never;
type NeverInter = string & number;
type ClosedViaAlias = { a: number; [k: string]: MyNever };
type ClosedViaInter = { a: number; [k: string]: NeverInter };
type RecMap = { [k: string]: RecMap };

function testAliasedNeverIndexKeyof(): void {
  const okA: keyof ClosedViaAlias = "a";
  const okB: keyof ClosedViaInter = "a";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bogusStr: keyof ClosedViaAlias = "nope";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bogusNum: keyof ClosedViaAlias = 42;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bogusInter: keyof ClosedViaInter = "nope";
  // Recursive non-bottom index signature must remain active.
  const recKey: keyof RecMap = "anything";
  const recNum: keyof RecMap = 0;
}
