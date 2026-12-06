// Declaration file (.d.mts) exporting a class without an explicit `declare`
// keyword: TypeScript treats all .d.mts files as ambient throughout.
export class AmbientMts {
  readonly a: number;
}
