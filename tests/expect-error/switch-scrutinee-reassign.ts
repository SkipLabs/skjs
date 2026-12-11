// When a clause reassigns the scrutinee variable and falls through, the clause
// it falls into is reached with that reassigned value, not the label that was
// matched at entry. So the scrutinee there is the union, over the ways the body
// is reached, of the scrutinee's value on each: the label on a direct entry,
// and whatever a falling clause left it at on a fallthrough entry.

// Reaching `case "b"` directly means `y` is "b"; reaching it by falling through
// `case "a"` (which set `y = c`) means `y` is "c". So `y` is "b" | "c" here, and
// returning it from a function typed "a" | "b" must be rejected: at runtime
// `scr("a", "c")` returns "c".
function reassignedScrutineeCarriesAcross(
  y: "a" | "b" | "c",
  c: "c",
): "a" | "b" {
  switch (y) {
    case "a":
      // @skjs-expect-warning Fallthrough case in switch; add a 'break'
      y = c;
    case "b":
      // @skjs-expect-error Type of returned value is not assignable to the function's return type
      return y;
    default:
      return "a";
  }
}

// The mirror case: reassigning the scrutinee to a value the fallen-into label
// also allows leaves it exactly that. `y` is "b" on the direct entry and "b" on
// the fallthrough (which set `y = b`), so `y` is "b" here — narrower than the
// "a" | "b" the entry labels would suggest.
function reassignedIntoLabelIsExact(y: "a" | "b", b: "b"): void {
  switch (y) {
    case "a":
      // @skjs-expect-warning Fallthrough case in switch; add a 'break'
      y = b;
    case "b":
      const z: "b" = y;
      break;
  }
}

// The union is exactly the direct-entry label and the carried value — neither
// dropping the carried "c" (unsound) nor keeping the entry label "a" that no
// path reaches here with (over-wide). `y` is "b" | "c".
function unionOfLabelAndCarried(y: "a" | "b" | "c", c: "c"): void {
  switch (y) {
    case "a":
      // @skjs-expect-warning Fallthrough case in switch; add a 'break'
      y = c;
    case "b":
      const z: "b" | "c" = y;
      break;
    default:
      break;
  }
}

// ——— #869 follow-up: case-label writes & scrutinee staleness ———

// An earlier case label reassigns the scrutinee variable `x` after the switch
// already evaluated `x`. When `case 1` matches, `x` is 2 at runtime, not 1.
function switchCaseMutatesScrutineeVar(x: 1 | 2): void {
  switch (x) {
    case (x = 2):
      break;
    case 1: {
      // @skjs-expect-error Type of value is not assignable to the variable's type annotation
      const z: 1 = x;
      break;
    }
  }
}

// An earlier case label reassigns an outer narrowed variable; because case
// labels were typed in a discarded subscope, the write vanished.
function switchCaseMutatesOuterNarrowedVar(tag: number): void {
  let x: number = 1;
  if (x === 1) {
    switch (tag) {
      case (x = 99):
        break;
      case 2: {
        // @skjs-expect-error Type of value is not assignable to the variable's type annotation
        const z: 1 = x;
        break;
      }
    }
  }
}

// Each case label's write must be merged incrementally; otherwise a later case
// label's overwrite hides an earlier case label's value when the earlier case
// matches and stops label evaluation.
function switchCaseIntermediateWritePreserved(
  tag: string,
  a: "a",
  b: "b",
  c: "c",
): void {
  let x: "a" | "b" | "c" = a;
  x = a;
  switch (tag) {
    case (x = b): {
      // @skjs-expect-error Type of value is not assignable to the variable's type annotation
      const z: "a" | "c" = x;
      break;
    }
    case (x = c):
      break;
  }
}

// A case-label write also outlives the switch even when no case matches.
function switchCaseWriteVisibleAfterSwitch(tag: number): void {
  let x: number = 1;
  if (x === 1) {
    switch (tag) {
      case (x = 99):
        break;
      case 2:
        break;
    }
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const z: 1 = x;
  }
}

// An earlier case label reassigns the base object of a member scrutinee `o.a`.
function switchCaseReassignsScrutineeBase(
  o1: { a: 1 | 2 },
  o2: { a: 1 | 2 },
): void {
  let o: { a: 1 | 2 } = o1;
  switch (o.a) {
    case (o = o2) === o1 ? 2 : 2:
      break;
    case 1: {
      // @skjs-expect-error Type of value is not assignable to the variable's type annotation
      const z: 1 = o.a;
      break;
    }
  }
}

// Preservation: a switch whose case labels have no writes still narrows
// normally.
function switchPlainCaseLabelsStillNarrow(x: 1 | 2): void {
  switch (x) {
    case 1: {
      const z: 1 = x;
      break;
    }
    case 2: {
      const z: 2 = x;
      break;
    }
  }
}
