// Intersecting a primitive-and-nullish union with a brand object distributes
// over null/undefined (dropping the nullish branches) rather than collapsing
// the entire intersection to `never`.

type UserId = string & { readonly __brand: "UserId" };
type NumId = number & { readonly __brand: "NumId" };

type MaybeStrBranded = (string | undefined) & { readonly __brand: "UserId" };
type NullableStrBranded = (string | null) & { readonly __brand: "UserId" };
type NullableMultiBranded = (string | number | null | undefined) & {
  readonly __brand: "FlexId";
};
type OnlyNullBranded = (null | undefined) & { readonly __brand: "UserId" };

function brandMaybeStr(s: string): MaybeStrBranded {
  return s as MaybeStrBranded;
}

function brandNullableStr(s: string): NullableStrBranded {
  return s as NullableStrBranded;
}

function brandNullableMulti(x: string | number): NullableMultiBranded {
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

// MaybeStrBranded is equivalent to UserId.
function maybeStrToUserId(x: MaybeStrBranded): UserId {
  return x;
}

function userIdToMaybeStr(x: UserId): MaybeStrBranded {
  return x;
}

type NumOrNullBranded = (number | null) & { readonly __brand: "NumId" };
function numIdToNumOrNullBranded(x: NumId): NumOrNullBranded {
  return x;
}
