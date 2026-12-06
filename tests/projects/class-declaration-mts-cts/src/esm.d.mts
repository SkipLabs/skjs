// Declaration file (.d.mts) exporting a class without an explicit `declare`
// keyword: TypeScript treats all .d.mts files as ambient throughout.
export class AmbientMts {
  // @skjs-expect-error Field 'a' has no initializer and is not assigned in the constructor
  readonly a: number;
}
