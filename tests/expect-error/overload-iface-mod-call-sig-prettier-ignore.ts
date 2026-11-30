// A modifier keyword before `(` in an interface (e.g. `public(x: string): number`)
// parses as a method named `public` and must NOT silently turn into a callable
// signature on the interface.
interface ModMethodName {
  public(x: string): number; }
