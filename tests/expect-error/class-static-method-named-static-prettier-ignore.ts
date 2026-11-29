// prettier-ignore
// FIXME: TypeScript allows `static static()` method named "static"
class StaticStaticMethod {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  static static(): number { return 1; } }
