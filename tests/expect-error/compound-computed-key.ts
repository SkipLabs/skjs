function compoundKey(): number {
  const box = { value: 1 };
  let count = 0;
  // FIXME: inferred literal-field widening also rejects ordinary read/write assignments.
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box[(count += 1) === 1 ? "value" : "value"] += 1;
  return count;
}

function annotatedCompoundKey(): number {
  const box: { value: number } = { value: 1 };
  let count = 0;
  box[(count += 1) === 1 ? "value" : "value"] += 1;
  return count;
}

function compoundKeyDotAdd(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box.value += 1;
}

function compoundKeySub(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] -= 1;
}

function compoundKeyMul(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] *= 2;
}

function compoundKeyDiv(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] /= 2;
}

function compoundKeyRem(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] %= 2;
}

function compoundKeyExp(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] **= 2;
}

function compoundKeyBitOr(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] |= 2;
}

function compoundKeyBitAnd(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] &= 2;
}

function compoundKeyBitXor(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] ^= 2;
}

function compoundKeyShl(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] <<= 1;
}

function compoundKeyShr(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] >>= 1;
}

function compoundKeyUshr(): void {
  const box = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] >>>= 1;
}

function compoundKeyStringConcat(): void {
  const box = { value: "a" };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] += "b";
}

function compoundKeyBigIntAdd(): void {
  const box = { value: 1n };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] += 2n;
}

function compoundKeyBigIntSub(): void {
  const box = { value: 1n };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] -= 2n;
}

function compoundKeyLogicalAnd(): void {
  const box = { flag: true };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["flag"] &&= false;
}

function compoundKeyLogicalOr(): void {
  const box = { flag: false };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["flag"] ||= true;
}

function compoundKeyNullishNum(cond: boolean): void {
  const box = { value: cond ? 1 : null };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] ??= 2;
}

function compoundKeyNullishStr(cond: boolean): void {
  const box = { value: cond ? "a" : undefined };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box["value"] ??= "b";
}

function compoundKeyUnionNumAdd(cond: boolean): void {
  const box = { a: 1, b: 2 };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box[k] += 1;
}

function compoundKeyUnionNumSub(cond: boolean): void {
  const box = { a: 1, b: 2 };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box[k] -= 1;
}

function compoundKeyUnionIncrDecr(cond: boolean): void {
  const box = { a: 1, b: 2 };
  const k: "a" | "b" = cond ? "a" : "b";
  box[k]++;
  box[k]--;
}

function compoundKeyUnionStrConcat(cond: boolean): void {
  const box = { a: "x", b: "y" };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box[k] += "z";
}

function compoundKeyUnionLogical(cond: boolean): void {
  const box = { a: true, b: false };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box[k] &&= false;
}

function compoundKeyUnionNullish(cond: boolean): void {
  const box = { a: cond ? 1 : null, b: cond ? 2 : null };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box[k] ??= 3;
}

function compoundKeyNumericObjKeys(cond: boolean): void {
  const box = { 0: 1, 1: 2 };
  const k: 0 | 1 = cond ? 0 : 1;
  // @skjs-expect-error Type is not assignable to the assignment target's type
  box[k] += 1;
}

function compoundKeyTupleElement(): void {
  const tup = [1, 2];
  // @skjs-expect-error Type is not assignable to the assignment target's type
  tup[0] += 1;
}

function compoundKeyTupleUnionIndex(cond: boolean): void {
  const tup = [1, 2];
  const idx: 0 | 1 = cond ? 0 : 1;
  // @skjs-expect-error Type is not assignable to the assignment target's type
  tup[idx] += 1;
}

function compoundKeyClosedObject(): void {
  const box: Closed<{ value: number }> = { value: 1 };
  box["value"] += 1;
}

function compoundKeyIndexSigNullish(): void {
  const dict: { [key: string]: number } = { a: 1 };
  dict["a"] ??= 2;
}

// --- Negative soundness cases (must stay rejected) ---

function rejectMixedUnionAdd(cond: boolean): void {
  const mixed = { a: 1, b: "x" };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Operator '+' cannot be applied to these types
  mixed[k] += 1;
}

function rejectMixedUnionIncr(cond: boolean): void {
  const mixed = { a: 1, b: "x" };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error The operand of an increment or decrement operator must be of type 'number'
  mixed[k]++;
}

function rejectAsConstAdd(): void {
  const frozen = { value: 1 } as const;
  // @skjs-expect-error Type is not assignable to the assignment target's type
  frozen["value"] += 1;
}

function rejectAsConstIncr(): void {
  const frozen = { value: 1 } as const;
  // @skjs-expect-error Type is not assignable to the assignment target's type
  frozen["value"]++;
}

function rejectReadonlyField(): void {
  const roField: { readonly value: number } = { value: 1 };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  roField["value"] += 1;
}

function rejectHalfReadonlyUnion(cond: boolean): void {
  const halfRo: { readonly a: number; b: number } = { a: 1, b: 2 };
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  halfRo[k] += 1;
}

function rejectSealedField(): void {
  const sealed = { value: 1 };
  const alias: { readonly value: 1 } = sealed;
  // @skjs-expect-error Type is not assignable to the assignment target's type
  sealed["value"] += 1;
  void alias;
}

function rejectSealedUnionField(cond: boolean): void {
  const sealedUnion = { a: 1, b: 2 };
  const aliasA: { readonly a: 1 } = sealedUnion;
  const k: "a" | "b" = cond ? "a" : "b";
  // @skjs-expect-error Type is not assignable to the assignment target's type
  sealedUnion[k] += 1;
  void aliasA;
}

function rejectPureNullNullishAssign(): void {
  const onlyNull = { value: null };
  // @skjs-expect-warning This operator has no effect; the operand is always null or undefined
  // @skjs-expect-error Type is not assignable to the assignment target's type
  onlyNull["value"] ??= 1;
}

function rejectWrongRhsNullishAssign(cond: boolean): void {
  const nullable = { value: cond ? 1 : null };
  // @skjs-expect-error Type is not assignable to the assignment target's type
  nullable["value"] ??= "bad";
}

function rejectIndexSigAdd(): void {
  const dict: { [key: string]: number } = { a: 1 };
  // @skjs-expect-error Operator '+' cannot be applied to these types
  dict["a"] += 1;
}

function rejectArrayIndexAdd(): void {
  const arr: number[] = [1, 2];
  // @skjs-expect-error Operator '+' cannot be applied to these types
  arr[0] += 1;
}

function rejectLiteralAfterIncr(): void {
  const box = { value: 1 };
  box["value"]++;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const one: 1 = box.value;
  void one;
}
