// Pinning test for `asserts` used as an ordinary type identifier rather than
// an assertion-predicate keyword (`asserts <name>` / `asserts <name> is T`).
// In TypeScript, `asserts` is contextual and introduces an assertion predicate
// only when followed by an identifier (or `this`) with no line terminator.

type asserts = number;

// @skjs-expect-error 'a variable name' expected
const x: asserts = 1;

export { x };
