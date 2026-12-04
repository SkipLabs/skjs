// Ambient variable declarations (`declare const` / `declare let` / `declare var`)
// currently only run `checkUniqueSymbolReadonly` in `checkDef_` and never
// normalize their type annotations — so invalid annotations on unused bindings
// escape detection (unlike `declare function` and `declare class`).

type Id<P extends string> = P;

// FIXME: should reject constraint violation on unused `declare const` (TS2344)
declare const unusedBadConstraint: Id<number>;

// FIXME: should reject constraint violation on unused `export declare const` (TS2344)
export declare const unusedBadExportConstraint: Id<number>;

// FIXME: should reject constraint violation on unused `declare let` (TS2344)
declare let unusedBadLetConstraint: Id<number>;

// FIXME: should reject constraint violation on unused `declare var` (TS2344)
declare var unusedBadVarConstraint: Id<number>;

// FIXME: should reject unknown type name on unused `declare const` (TS2304)
declare const unusedUnknownType: DoesNotExist;

// FIXME: should reject non-array rest parameter on unused `declare const` (TS2370)
declare const unusedBadRest: (...x: number) => void;

// FIXME: should reject self-referential `typeof` annotation on unused `declare const` (TS2502)
declare const unusedCircularTypeof: typeof unusedCircularTypeof;

// FIXME: should reject `unique symbol` on unused `declare let` (TS1332)
declare let unusedBadUniqueSymbol: unique symbol;

// FIXME: should reject constraint violation in a multi-declarator ambient declaration
declare const multiValid: Id<string>, multiInvalid: Id<number>;

// Valid unused ambient declarations must stay accepted.
declare const validConst: Id<string>;
export declare const validExportConst: Id<"literal">;
declare const validUniqueSymbol: unique symbol;
declare const validObjUniqueSymbol: { readonly k: unique symbol };
