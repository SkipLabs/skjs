declare const tag: unique symbol;

type TaggedFn = ((x: number) => string) & { [tag]: boolean };
type TaggedCtor = (new (x: number) => string) & { [tag]: boolean };

function testCallableWithSymbol(fn: TaggedFn): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '{ [typeof tag]: boolean; (number): string; }'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  const bad: number = fn;
}

function testConstructibleWithSymbol(ctor: TaggedCtor): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '{ [typeof tag]: boolean; new (number): string; }'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  const bad: number = ctor;
}

function testReadonlySymbolProperty(x: { readonly [tag]: number }): void {
  // FIXME: TypePp::renderObjectMembers omits `readonly` on symbol properties.
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '{ [typeof tag]: number; }'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  const bad: number = x;
}
