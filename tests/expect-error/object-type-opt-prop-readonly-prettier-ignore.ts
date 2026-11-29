// prettier-ignore
// FIXME: TypeScript allows optional property named "readonly" in object types
type OptionalPropNamedReadonly = {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  readonly?: number; };
