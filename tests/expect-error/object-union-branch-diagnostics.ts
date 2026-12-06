// Diagnostic precision for constructible targets and multi-branch object unions
// (follow-ups to #660 / #1186).

class Bar {
  readonly b: string = "x";
}

// A constructible target (`new () => Bar`) carries `call = CFunction()` solely
// because constructible implies [[Call]]. Currently `STRecFieldsCall` reports
// "Missing call signature" instead of "Missing constructor signature".
function missingCtorTarget(x: { readonly a: number }): new () => Bar {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type '{ readonly a: number; }'
  // @skjs-expect-error-line3 is not assignable to type 'new () => Bar'
  // @skjs-expect-error-line4 Missing call signature
  return x;
}
