// Ambient variable declarations (`declare const` / `declare let` / `declare var`)
// normalize their type annotations at the declaration site, even when the
// binding is never referenced (mirroring `declare function` and `declare class`).

type Id<P extends string> = P;

// @ts-expect-error Type argument does not satisfy the constraint
declare const unusedBadConstraint: Id<number>;

// @ts-expect-error Type argument does not satisfy the constraint
export declare const unusedBadExportConstraint: Id<number>;

// @ts-expect-error Type argument does not satisfy the constraint
declare let unusedBadLetConstraint: Id<number>;

// @ts-expect-error Type argument does not satisfy the constraint
declare var unusedBadVarConstraint: Id<number>;

// @ts-expect-error Cannot find type 'DoesNotExist'
declare const unusedUnknownType: DoesNotExist;

// @ts-expect-error A rest parameter must be of an array type.
declare const unusedBadRest: (...x: number) => void;

// @ts-expect-error 'unusedCircularTypeof' is referenced directly or indirectly in its own type annotation
declare const unusedCircularTypeof: typeof unusedCircularTypeof;

// @ts-expect-error A 'unique symbol' type is only allowed in a top-level 'const' declaration, a 'static readonly' member, or an imported 'const' binding
declare let unusedBadUniqueSymbol: unique symbol;

// @ts-expect-error Type argument does not satisfy the constraint
declare const multiValid: Id<string>, multiInvalid: Id<number>;

// Valid unused ambient declarations stay accepted.
declare const validConst: Id<string>;
export declare const validExportConst: Id<"literal">;
declare const validUniqueSymbol: unique symbol;
declare const validObjUniqueSymbol: { readonly k: unique symbol };
