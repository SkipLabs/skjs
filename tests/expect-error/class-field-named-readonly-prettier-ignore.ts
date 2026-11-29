// prettier-ignore
// FIXME: TypeScript allows "readonly" as a class field name
class ReadonlyField {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  readonly: number = 1; }
