// Explicit `false` on a conformance sub-option opts back out even when the
// umbrella `conformance: true` is enabled.

function getNum(): number {
  return 1;
}

function f(): void {
  // @skjs-expect-error Unexpected 'var'; use 'let' or 'const' instead
  var x = 1;
  x = 2;
}

var topVar = 1;

function readTop(): number {
  return topVar;
}

// @skjs-expect-error This expression was expected to be of type 'void'
getNum();

class C {
  foo!: string;
}
