declare const tag: unique symbol;

type TaggedFn = ((x: number) => string) & { [tag]: boolean };
type TaggedCtor = (new (x: number) => string) & { [tag]: boolean };

function testCallableWithSymbol(fn: TaggedFn): void {
  // FIXME: TypePp::bareSignature drops `[typeof tag]: boolean`.
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '(number) => string'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  const bad: number = fn;
}

function testConstructibleWithSymbol(ctor: TaggedCtor): void {
  // FIXME: TypePp::bareSignature drops `[typeof tag]: boolean`.
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type 'new (number) => string'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  const bad: number = ctor;
}
