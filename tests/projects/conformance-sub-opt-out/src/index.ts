// Explicit `false` on a conformance sub-option opts back out even when the
// umbrella `conformance: true` is enabled.

function getNum(): number {
  return 1;
}

function f(): void {
  var x = 1;
  x = 2;
}

var topVar = 1;

function readTop(): number {
  return topVar;
}

getNum();

class C {
  foo!: string;
}
