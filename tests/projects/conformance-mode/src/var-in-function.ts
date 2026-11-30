// Conformance mode (`"conformance": true`, via its `allowVar` sub-option):
// `var` in a function body is accepted with sound function-scoped hoisting
// semantics (SkipLabs/skjs#841).

function f(): void {
  var x = 1;
  x = 2;
}

function g(): void {
  var s = "a";
  // @skjs-expect-error Type is not assignable to the variable's type
  s = 1;
}
