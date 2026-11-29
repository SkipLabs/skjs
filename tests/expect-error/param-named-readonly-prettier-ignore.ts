// prettier-ignore
// FIXME: TypeScript allows "readonly" as a parameter name
function paramNamedReadonly(
  // @skjs-expect-error 'a variable name' expected
  readonly: number): number { return readonly; }
