// Individual conformance sub-options can be enabled without turning on the
// `conformance` umbrella or `allowVar`.

function getNum(): number {
  return 1;
}

var topVar = 1;

let topLet = 2;

function readTop(): number {
  return topVar;
}

getNum();

class C {
  foo!: string;
}

function f(): void {
  // @skjs-expect-error Unexpected 'var'; use 'let' or 'const' instead
  var x = 1;
  x = 2;
}
