// prettier-ignore
// FIXME: TypeScript allows modifier keywords as property names in object literals
function objectLiteralModifierName(): void {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  const o = { public: 1 }; void o; }
