// Declaration file (.d.cts) exporting a class without an explicit `declare`
// keyword: TypeScript treats all .d.cts files as ambient throughout.
export class AmbientCts {
  // @skjs-expect-error Field 'a' has no initializer and is not assigned in the constructor
  readonly a: number;
}
