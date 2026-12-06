// Mixing a mapped type with extra properties or methods is rejected with TS7061
// (SkipLabs/skjs#76).
// (File uses `-prettier-ignore` because Prettier itself rejects TS7061 syntax.)

// @skjs-expect-error A mapped type may not declare properties or methods.
type MappedPlusMember = { [K in "a"]: number; b: string };

// @skjs-expect-error A mapped type may not declare properties or methods.
type MemberPlusMapped = { b: string; [K in "a"]: number };
