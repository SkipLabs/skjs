// prettier-ignore
// FIXME: TypeScript allows property named "readonly" in object types
type PropNamedReadonly = {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  readonly: number; };
