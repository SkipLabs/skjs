// prettier-ignore
// FIXME: TypeScript allows generic method named "readonly" in object types
type GenericReadonlyMethod = {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  readonly <T>(x: T): T; };
