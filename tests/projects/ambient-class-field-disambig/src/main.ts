// Two ambient classes with the same name in different modules each declaring
// an un-annotated field `pub`. Placeholders are keyed on the declaring class
// name and defining file, so:
// 1. Same-named classes in different modules are distinct opaque types — both
//    via aliased imports and via unaliased module-typed values — and
//    diagnostics disambiguate them with `#1` / `#2`.
// 2. The same class imported under two different aliases shares one opaque
//    atom.
import { C as CA, C as CA2, instA } from "./a.js";
import { C as CB, instB } from "./b.js";

function assignCrossModuleAliased(a: CA, b: CB): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  // @skjs-expect-error-line2 Type 'field "pub" of class "C" without a type annotation#1'
  // @skjs-expect-error-line3 is not assignable to type 'field "pub" of class "C" without a type annotation#2'
  b.pub = a.pub;
}

function assignCrossModuleUnaliased(): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  // @skjs-expect-error-line2 Type 'field "pub" of class "C" without a type annotation#1'
  // @skjs-expect-error-line3 is not assignable to type 'field "pub" of class "C" without a type annotation#2'
  instB.pub = instA.pub;
}

function assignSameClassTwoAliases(a1: CA, a2: CA2): void {
  a2.pub = a1.pub;
}
