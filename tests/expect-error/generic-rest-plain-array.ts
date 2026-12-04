// Soundness test: generic bare-TVar rest parameters (`...args: T`) always
// receive a freshly allocated plain JS `Array` at runtime, never an `Array`
// subclass or an array/tuple intersection carrying extra properties.

class MyArray extends Array<string> {
  tag: number = 1;
}

type TaggedArray = readonly string[] & { readonly tag: number };
type TaggedTuple = readonly [string, string] & { readonly tag: number };

function makeRest<T extends readonly string[]>(...args: T): T {
  return args;
}

// `makeRest<MyArray>("a", "b")` returns a plain Array at runtime, not a
// `MyArray`, so it must be rejected.
function testArraySubclass(): number {
  // @skjs-expect-error Rest arguments are always a plain Array at runtime and cannot satisfy this rest parameter type
  const r1: MyArray = makeRest<MyArray>("a", "b");
  return r1.tag;
}

// `makeRest<TaggedArray>("a", "b")` returns a plain Array without `.tag`, so
// it must be rejected.
function testTaggedArray(): number {
  // @skjs-expect-error Rest arguments are always a plain Array at runtime and cannot satisfy this rest parameter type
  const r2: TaggedArray = makeRest<TaggedArray>("a", "b");
  return r2.tag;
}

// `makeRest<TaggedTuple>("a", "b")` returns a plain Array without `.tag`, so
// it must be rejected.
function testTaggedTuple(): number {
  // @skjs-expect-error Rest arguments are always a plain Array at runtime and cannot satisfy this rest parameter type
  const r3: TaggedTuple = makeRest<TaggedTuple>("a", "b");
  return r3.tag;
}

// Valid plain array / tuple instantiations must continue to pass.
function testValidPlainInstantiations(): void {
  const r4: [string, string] = makeRest<[string, string]>("a", "b");
  const r5: readonly [string, string] = makeRest<readonly [string, string]>(
    "a",
    "b",
  );
  const r6: readonly string[] = makeRest<readonly string[]>("a", "b");
  const r7: string[] = makeRest<string[]>("a", "b");
  const r8: readonly [string, string] = makeRest("a", "b");
  void r4;
  void r5;
  void r6;
  void r7;
  void r8;
}
