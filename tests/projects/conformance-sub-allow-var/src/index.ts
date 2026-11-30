// Enabling `allowVar` alone allows function-body `var` declarations while
// keeping the other conformance relaxations off.

function getNum(): number {
  return 1;
}

function f(): void {
  // @skjs-expect-error Unexpected 'var'; use 'let' or 'const' instead
  var x = 1;
  x = 2;
}

// @skjs-expect-error toplevel var is not supported by SKJS (ignored)
// @skjs-expect-error Only 'const' members are supported in this position by SKJS
var topVar = 1;

function readTop(): number {
  return topVar;
}

// @skjs-expect-error This expression was expected to be of type 'void'
getNum();

class C {
  // @skjs-expect-error Definite assignment assertion ('!') on a class field is not supported by SKJS
  foo!: string;
}
