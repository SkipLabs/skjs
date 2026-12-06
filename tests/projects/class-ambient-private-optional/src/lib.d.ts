// Ambient .d.ts class (structural: no classIdentity) with an optional private
// property. Only instances of SecretBox or its subclasses carry the private
// declaration; unrelated objects omitting `secret` must be rejected.
export declare class SecretBox {
  readonly a: number;
  private readonly secret?: string;
}
