// Declaration file (.d.cts) exporting a class without an explicit `declare`
// keyword: TypeScript treats all .d.cts files as ambient throughout.
export class AmbientCts {
  readonly a: number;
}
