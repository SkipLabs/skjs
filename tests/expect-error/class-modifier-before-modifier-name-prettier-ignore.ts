// prettier-ignore
// FIXME: TypeScript allows modifier keywords after modifiers (e.g. `public public: number`)
class PublicPublicField {
  // @skjs-expect-error 'a variable name' or 'a number' or '-' or ''' or '"' expected
  public public: number = 1; }
