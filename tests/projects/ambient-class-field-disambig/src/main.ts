// Pinning test for cross-module ambient class field placeholders:
// 1. Placeholders use the import alias (`CA`/`CB`) instead of the declaring
//    class name (`C`) and lack file-qualified IDs.
// 2. Unaliased cross-module `C` values (`instA`, `instB`) collide on the same
//    placeholder ID and unsoundly accept `instB.pub = instA.pub`.
// 3. The same class imported under two aliases (`CA`, `CA2`) gets distinct
//    placeholder names and falsely rejects `a2.pub = a1.pub`.
import { C as CA, C as CA2, instA } from "./a.js";
import { C as CB, instB } from "./b.js";

function assignCrossModuleAliased(a: CA, b: CB): void {
  // FIXME: should report declaring class "C" with #1 / #2 disambiguation.
  // @skjs-expect-error Type is not assignable to the assignment target's type
  // @skjs-expect-error-line2 Type 'field "pub" of class "CA" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'field "pub" of class "CB" without a type annotation'
  b.pub = a.pub;
}

function assignCrossModuleUnaliased(): void {
  // FIXME: unsoundly accepted because both modules mint the same placeholder ID.
  instB.pub = instA.pub;
}

function assignSameClassTwoAliases(a1: CA, a2: CA2): void {
  // FIXME: falsely rejected because placeholders key on the import alias.
  // @skjs-expect-error Type is not assignable to the assignment target's type
  // @skjs-expect-error-line2 Type 'field "pub" of class "CA" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'field "pub" of class "CA2" without a type annotation'
  a2.pub = a1.pub;
}
