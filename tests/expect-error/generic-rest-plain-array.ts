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

// PINNED SOUNDNESS HOLE: `makeRest<MyArray>("a", "b")` returns a plain Array,
// not a `MyArray`, so `r1.tag` is `undefined` at runtime despite being typed `number`.
function testArraySubclass(): number {
  const r1: MyArray = makeRest<MyArray>("a", "b");
  return r1.tag;
}

// PINNED SOUNDNESS HOLE: `makeRest<TaggedArray>("a", "b")` returns a plain Array
// without `.tag`, so `r2.tag` is `undefined` at runtime.
function testTaggedArray(): number {
  const r2: TaggedArray = makeRest<TaggedArray>("a", "b");
  return r2.tag;
}

// PINNED SOUNDNESS HOLE: `makeRest<TaggedTuple>("a", "b")` returns a plain Array
// without `.tag`, so `r3.tag` is `undefined` at runtime.
function testTaggedTuple(): number {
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
