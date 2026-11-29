// prettier-ignore
// FIXME: TypeScript allows method named "readonly" in interfaces
interface InterfaceReadonlyMethod {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  readonly(): string; }
