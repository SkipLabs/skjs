// A local declaration named `Promise` is not the global builtin `Promise<T>`
// type; async return annotations referencing it must be rejected with TS1064.

// @skjs-expect-error Duplicate class declaration 'Promise'
// @skjs-expect-error Merging 'Promise' with its library declaration in a .d.ts stub is not supported by SKJS (ignored)
export interface Promise<T> {
  readonly value: T;
}

// @skjs-expect-error Duplicate class declaration 'Promise'
// @ts-expect-error The return type of an async function must be the global Promise<T> type
export async function testShadowedPromise(): Promise<number> {
  return 1;
}
