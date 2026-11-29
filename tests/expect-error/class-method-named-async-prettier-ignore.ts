// prettier-ignore
// FIXME: TypeScript allows "async" as a class method name
class AsyncMethod {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  async(): number { return 1; } }
