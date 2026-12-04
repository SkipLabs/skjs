// Regression test: aliased/computed `never` index signatures (`type MyNever = never`,
// `type InterNeverAlias = string & number`, `GenClosed<MyNever>`, class and
// mapped-type never indexes) are canonicalized to `TType::bottom`, so all
// downstream `.get.isBottom()` checks (keyof, indexed access `T[K]`, runtime
// property reads, and `in` narrowing) treat them identically to literal `never`.

type MyNever = never;
type ClosedAlias = { a: number; [k: string]: MyNever };
type GenClosed<T> = { a: number; [k: string]: T };
type InterNeverAlias = string & number;
type InterNever = { a: number; [k: string]: InterNeverAlias };
type MappedNever = { [K in string]: MyNever };

class ClassNeverIdx {
  [k: string]: MyNever;
  a: number = 1;
}

// 1. Object type literal with aliased never index
// @skjs-expect-error Property 'missing' does not exist on this type
function testClosedAliasMissingKey(v: ClosedAlias["missing"]): void {
  const _check: never = v;
  void _check;
}

// @skjs-expect-error This type has no matching index signature for type 'string'
function testClosedAliasStringIndex(v: ClosedAlias[string]): void {
  const _check: number = v;
  void _check;
}

function testClosedAliasRuntimeRead(o: ClosedAlias): void {
  // @skjs-expect-error Property 'missing' does not exist on this type
  const x: undefined = o["missing"];
  void x;
}

function testClosedAliasInNarrowing(o: ClosedAlias): number {
  // @skjs-expect-warning This condition is always false
  if ("missing" in o) {
    const dead: never = o;
    return dead;
  }
  return o.a;
}

// 2. Generic alias instantiated with aliased never
// @skjs-expect-error Property 'missing' does not exist on this type
function testGenClosedMissingKey(v: GenClosed<MyNever>["missing"]): void {
  const _check: never = v;
  void _check;
}

// @skjs-expect-error This type has no matching index signature for type 'string'
function testGenClosedStringIndex(v: GenClosed<MyNever>[string]): void {
  const _check: number = v;
  void _check;
}

function testGenClosedRuntimeRead(o: GenClosed<MyNever>): void {
  // @skjs-expect-error Property 'missing' does not exist on this type
  const x: undefined = o["missing"];
  void x;
}

// 3. Class with aliased never index
// @skjs-expect-error Property 'missing' does not exist on this type
function testClassNeverIdxMissingKey(v: ClassNeverIdx["missing"]): void {
  const _check: never = v;
  void _check;
}

function testClassNeverIdxRuntimeRead(c: ClassNeverIdx): void {
  // @skjs-expect-error Property 'missing' does not exist on this type
  const x: undefined = c["missing"];
  void x;
}

// 4. Intersection-never and mapped-never indexes
// @skjs-expect-error Property 'missing' does not exist on this type
function testInterNeverMissingKey(v: InterNever["missing"]): void {
  const _check: never = v;
  void _check;
}

// @skjs-expect-error This type has no matching index signature for type 'string'
function testMappedNeverStringIndex(v: MappedNever[string]): void {
  const _check: never = v;
  void _check;
}

// 5. Recursive index signatures must NOT be misclassified as bottom (cycle-safety).
type Rec = { [k: string]: Rec };
type MutA = MutB;
type MutB = { [k: string]: MutA };

function testRecursiveIndexesStayValid(
  k1: keyof Rec,
  v1: Rec["anything"],
  k2: keyof MutA,
  v2: MutA["anything"],
): void {
  const _k1s: keyof Rec = "foo";
  const _k1n: keyof Rec = 0;
  const _v1: Rec = v1;
  const _k2s: keyof MutA = "bar";
  const _v2: MutA = v2;
  void k1;
  void k2;
  void _k1s;
  void _k1n;
  void _v1;
  void _k2s;
  void _v2;
}
