// Phantom branded object types (issue #1259):
// Only uninhabited required readonly unique-symbol markers (e.g.
// `{ readonly [sym]: never }`, type-fest's `{ readonly [tag]: { readonly [P in K]: never } }`,
// or `{ readonly [tag]: { readonly tag: K; readonly __phantom: never } }`)
// attach as phantom brands onto objects, interfaces, arrays, and tuples.
// Ordinary intersections (string-named fields, inhabited symbol fields,
// optional-never fields) are NEVER treated as spurious brands.

declare const catBrand: unique symbol;
declare const dogBrand: unique symbol;
declare const frozenBrand: unique symbol;
declare const tagSym: unique symbol;

type Cat = { readonly name: string } & { readonly [catBrand]: never };
type Dog = { readonly name: string } & { readonly [dogBrand]: never };

type Tagged<T, K extends string> = T & {
  readonly [tagSym]: { readonly [P in K]: never };
};

interface UserRecord {
  readonly id: string;
  readonly email: string;
}

type ValidatedConfig = Tagged<
  { readonly host: string; readonly port: number },
  "ValidatedConfig"
>;
type SanitizedConfig = Tagged<
  { readonly host: string; readonly port: number },
  "SanitizedConfig"
>;
type FrozenConfig = ValidatedConfig & { readonly [frozenBrand]: never };
type SavedUser = Tagged<UserRecord, "SavedUser">;
type SortedNums = Tagged<readonly number[], "SortedNums">;

type GenericTagged<T, K extends string> = T & {
  readonly [tagSym]: { readonly tag: K; readonly __phantom: never };
};

// --- 1. Construction via `as` (pinned as rejected before #1259) ---

function makeCat(name: string): Cat {
  const raw = { name };
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return raw as Cat;
}

function makeValidatedConfig(host: string, port: number): ValidatedConfig {
  const cfg = { host, port };
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return cfg as ValidatedConfig;
}

function freezeConfig(cfg: ValidatedConfig): FrozenConfig {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return cfg as FrozenConfig;
}

function makeSavedUser(u: UserRecord): SavedUser {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return u as SavedUser;
}

function makeSortedNums(xs: readonly number[]): SortedNums {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return xs as SortedNums;
}

function makeGenericTagged<T extends object, K extends string>(
  x: T,
): GenericTagged<T, K> {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return x as GenericTagged<T, K>;
}

// --- 2. Subtyping & operations ---

function upcastToPlain(cat: Cat, cfg: FrozenConfig): string {
  const plainCat: { readonly name: string } = cat;
  const validated: ValidatedConfig = cfg;
  return plainCat.name + validated.host;
}

function plainNotAssignableToCat(): Cat {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { name: "Milo" };
}

function catNotAssignableToDog(cat: Cat): Dog {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return cat;
}

function validatedNotAssignableToSanitized(
  cfg: ValidatedConfig,
): SanitizedConfig {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return cfg;
}

function crossBrandCastRejected(cat: Cat): Dog {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return cat as Dog;
}

function wrongBaseCastRejected(): Cat {
  const bad = { age: 3 };
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return bad as Cat;
}

// Spread must drop phantom brands (currently pinned as accepted because
// `[tagSym]` is still treated as a real symbol field on the TObject).
function spreadDropsBrand(cfg: ValidatedConfig): ValidatedConfig {
  return { ...cfg, port: -1 };
}

// Type-predicate narrowing on union of branded objects
declare function isCat(x: Cat | Dog): x is Cat;
declare function makeDog(name: string): Dog;
function narrowBrandedObjectUnion(x: Cat | Dog): Dog {
  if (isCat(x)) {
    const _c: Cat = x;
    return makeDog(_c.name);
  }
  return x;
}

// --- 3. Soundness: phantom symbol brand must NOT be readable after #1259 ---
// Currently pinned as accepted (readable as `never` / `{ Cat: never }`).
function readCatBrand(cat: Cat): unknown {
  return cat[catBrand];
}

function readTaggedBrand(cfg: ValidatedConfig): unknown {
  return cfg[tagSym];
}

// --- 4. Zero spurious brands: ordinary intersections stay real properties ---

type WithKind = { a: number } & { readonly kind: "A" };
function withKindIsReal(x: WithKind): "A" {
  return x.kind;
}
function cannotForgeWithKind(): WithKind {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return { a: 1 } as WithKind;
}

type RealNamedBrandField = { a: number } & { readonly __brand: "Real" };
function realNamedFieldIsReadable(x: RealNamedBrandField): "Real" {
  return x.__brand;
}
function cannotForgeRealNamedField(): RealNamedBrandField {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return { a: 1 } as RealNamedBrandField;
}

const liveSym: unique symbol = Symbol();
type WithLiveSym = { a: number } & { readonly [liveSym]: string };
function liveSymFieldIsReadable(x: WithLiveSym): string {
  return x[liveSym];
}
function cannotForgeLiveSym(): WithLiveSym {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return { a: 1 } as WithLiveSym;
}

declare const extSym: unique symbol;
type WithExtSym = { a: number } & { readonly [extSym]: string };
function extSymFieldIsReadable(x: WithExtSym): string {
  return x[extSym];
}
function cannotForgeExtSym(): WithExtSym {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return { a: 1 } as WithExtSym;
}

declare const optSym: unique symbol;
type OptionalNeverSym = { a: number } & { readonly [optSym]?: never };
function optionalNeverSymAcceptsPlain(): OptionalNeverSym {
  return { a: 1 };
}
