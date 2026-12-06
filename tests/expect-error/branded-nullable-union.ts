// Intersecting a primitive-and-nullish union with a brand object must distribute
// over null/undefined (dropping the nullish branches) rather than collapsing the
// entire intersection to `never`.

type UserId = string & { readonly __brand: "UserId" };
type NumId = number & { readonly __brand: "NumId" };

type MaybeStrBranded = (string | undefined) & { readonly __brand: "UserId" };
type NullableStrBranded = (string | null) & { readonly __brand: "UserId" };
type NullableMultiBranded = (string | number | null | undefined) & {
  readonly __brand: "FlexId";
};
type OnlyNullBranded = (null | undefined) & { readonly __brand: "UserId" };

// Pinned before fix: MaybeStrBranded collapsed to `never`, so branding a string
// into it failed with SKJS2003.
function brandMaybeStr(s: string): MaybeStrBranded {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return s as MaybeStrBranded;
}

function brandNullableStr(s: string): NullableStrBranded {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return s as NullableStrBranded;
}

function brandNullableMulti(x: string | number): NullableMultiBranded {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return x as NullableMultiBranded;
}

// Null/undefined must NOT be assignable into the branded result.
function rejectUndefinedBrand(u: undefined): MaybeStrBranded {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return u as MaybeStrBranded;
}

// OnlyNullBranded is genuinely `never`.
function onlyNullIsNever(x: OnlyNullBranded): never {
  return x;
}

// MaybeStrBranded is assignable to UserId (and vice versa once fixed).
function maybeStrToUserId(x: MaybeStrBranded): UserId {
  return x;
}

function userIdToMaybeStr(x: UserId): MaybeStrBranded {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Pure primitive union with brand still works.
type NumOrNullBranded = (number | null) & { readonly __brand: "NumId" };
function numIdToNumOrNullBranded(x: NumId): NumOrNullBranded {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}
