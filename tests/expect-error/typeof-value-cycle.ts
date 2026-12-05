// A value whose type refers to itself through `typeof` (issue #999).
//
// `typeof v` reads v's declared type, so a value typed as its own `typeof`,
// directly or through other values, has a type that requires itself. Until the
// cycle was cut, resolving one of these never terminated. Each ambient value
// declaration validates its own annotation, so every declaration in the cycle
// reports TS2502 (matching tsc).

// A value typed as its own typeof: the reference closes the cycle on the same
// line it opens it.
// @ts-expect-error 'selfV' is referenced directly or indirectly in its own type annotation
declare const selfV: typeof selfV;
type UseSelf = typeof selfV;

// Two values, each typed as the other's typeof: each declaration reports the
// cycle when normalized.
// @ts-expect-error 'mutualW' is referenced directly or indirectly in its own type annotation
declare const mutualV: typeof mutualW;
// @ts-expect-error 'mutualV' is referenced directly or indirectly in its own type annotation
declare const mutualW: typeof mutualV;
type UseMutual = typeof mutualV;

// A longer cycle through three values: each declaration reports the cycle.
// @ts-expect-error 'cycleB' is referenced directly or indirectly in its own type annotation
declare const cycleA: typeof cycleB;
// @ts-expect-error 'cycleC' is referenced directly or indirectly in its own type annotation
declare const cycleB: typeof cycleC;
// @ts-expect-error 'cycleA' is referenced directly or indirectly in its own type annotation
declare const cycleC: typeof cycleA;
type UseCycle = typeof cycleA;

/////////////////////////////////////////////////////////////////////////////
// Legal: a value's typeof that does not lead back to itself.
/////////////////////////////////////////////////////////////////////////////

// Resolving through another value that is not part of a cycle is fine.
declare const base: { a: string };
declare const alias: typeof base;
type UseAlias = typeof alias;

// The same value named by two different aliases is not a cycle.
declare const shared: { b: number };
type First = typeof shared;
type Second = typeof shared;
