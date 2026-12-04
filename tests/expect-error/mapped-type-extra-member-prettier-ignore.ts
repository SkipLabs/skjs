// Mixing a mapped type with extra properties or methods is currently accepted
// instead of rejected with TS7061 (SkipLabs/skjs#76).
// (File uses `-prettier-ignore` because Prettier itself rejects TS7061 syntax.)

type MappedPlusMember = { [K in "a"]: number; b: string };
function testMappedPlusMember(x: MappedPlusMember): [number, string] {
  return [x.a, x.b];
}

type MemberPlusMapped = { b: string; [K in "a"]: number };
function testMemberPlusMapped(x: MemberPlusMapped): [number, string] {
  return [x.a, x.b];
}
