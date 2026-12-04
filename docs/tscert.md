# TScert Integration Guide & Plan

[TScert](https://github.com/cristianoc/TScert) (`@cristianoc/tscert`) is a proof-carrying safety checker for strict TypeScript backed by a Lean 4 formal operational calculus (`SinglePass.lean`, headline theorem `mode8Accepted_sound`). For every code unit it accepts, it synthesizes untrusted type, effect, and loop-invariant proposals and validates them in a single forward pass proved sound in Lean.

SKJS itself is implemented in Skip (`src/*.sk`), so TScert is **not** used to verify SKJS's own source code. Instead, TScert serves as an **advisory differential soundness guideline** on TypeScript programs alongside `tsc@5.7.3 --strict --noEmit` and `tsc@7 --strict --noEmit`.

## Why TScert Is a Guideline, Not a 100% Ground-Truth Oracle

TScert provides strong signal on TypeScript soundness, but **its verdicts are proved relative to its own formal model, not directly against ECMAScript / V8 / Node.js**. Treat TScert as a high-signal sounding board — never as an infallible oracle in either direction:

1. **`verified` does not unconditionally guarantee runtime safety in JS.** TScert's soundness theorem (`mode8Accepted_sound`) proves that the lowered calculus graph never gets stuck under TScert's operational semantics. Gaps can still exist in TScert's trusted computing base (TCB):
   - **AST-to-calculus lowering**: mismatches between TypeScript/JavaScript runtime behavior and the lowered `Tm`/`CallCode` graph (e.g., prototype-chain lookups, getters/proxies, implicit coercions, `this` binding, property descriptors, evaluation-order edge cases).
   - **Operational calculus vs. JavaScript engines**: subtle ECMAScript corner cases outside or mis-modeled by the calculus.
   - **Reviewed library / host overlays**: TScert trusts hand-written `.d.ts` and runtime contracts; an overly optimistic stdlib contract can admit unsound code (just like `lib.es*.d.ts` in `tsc`).
   - **Caller and boundary assumptions**: shallow per-function verification assumes callers and external imports obey their declared contracts and kinded-world invariants.
2. **`unverified` does not prove a program is unsound.** TScert's single-pass proof search is necessarily incomplete:
   - A safe program may fail proof search simply because it lacks TScert-specific annotations (`@requires`, `@ensures`, `@invariant`, `Modifies<...>`, `SafeInt`, `Dense<T>`) or TScert-friendly code shapes (hoisting narrowed fields to `const` locals, replacing `.map` with `for` loops, using `readonly` arrow fields instead of method syntax, or breaking mutually recursive SCCs).
   - SKJS and TScert may enforce soundness via different (equally sound) typing disciplines.
3. **Ground truth remains a concrete runtime counterexample (or first-principles ECMAScript semantics).** To confirm a real soundness hole — in `tsc`, in SKJS, or in TScert's model — construct a minimal strict TypeScript repro whose execution under Node.js actually violates its static type (e.g., `undefined` or `number` inhabiting a `string` binding, a runtime `TypeError`, a mutated `readonly` field, or a falsified tuple length), or demonstrate the violation against ECMAScript semantics.

### How the Three Cross-Checkers Complement Each Other

| Tool | Role in SKJS | Limitations |
| --- | --- | --- |
| `tsc@5.7.3 --strict --noEmit` & `tsc@7 --strict --noEmit` | **Upper bound on permissiveness** — SKJS should not be more permissive than `tsc --strict` (unless documented). Prefer TS 7 when 5.7 and 7 disagree. | Deliberately unsound in many areas (see [typescript-soundness-holes.md](typescript-soundness-holes.md)). |
| `tscert` (`@cristianoc/tscert`) | **Model-based soundness guideline** — highlights potential soundness holes when SKJS accepts what TScert refuses, and candidate safe programs when TScert verifies what SKJS rejects. | Proves safety only against its formal model and TCB; incomplete proof search produces false `unverified` results; supports a restricted TypeScript fragment. |
| Concrete JS / Node.js repro + ECMAScript reasoning | **Ground truth** for confirming soundness holes vs. model/proof-search artifacts. | Manual to construct and audit. |

## Where TScert Fits in the SKJS Process

| Layer | Role | Enforcement |
| --- | --- | --- |
| **Local dev** | On-demand check of a single `/tmp` repro or small corpus subset when investigating soundness edge cases. | Optional; cached locally via `TSCERT_STAGE_STORE`. |
| **Agent workflow** ([AGENTS.md](../AGENTS.md), [testing.md](testing.md)) | Optional third cross-check alongside `tsc@5.7.3` and `tsc@7` when triaging an SKJS-vs-`tsc` disagreement or adding entries to [typescript-soundness-holes.md](typescript-soundness-holes.md). | Advisory guideline — always verify surprising verdicts independently. |
| **CI — per-PR** | **Never** in the required `ci/circleci: build` gate. Optional non-blocking GitHub Actions check on changed `.ts` files once a baseline exists. | Advisory only (never merge-blocking). |
| **CI — scheduled (nightly/weekly)** | Differential sweep over `examples/src/`, `generated-examples/`, and eligible `tests/expect-error/` files, diffed against a checked-in baseline manifest. | Advisory report / artifact. |
| **Regression tracking** | Track trends in (a) `SKJS=accept, tscert=unverified` candidates worth auditing for soundness holes, and (b) `SKJS=reject, tscert=verified` candidates worth auditing for over-strictness. | Periodic human/agent triage. |

## Interpreting Disagreements (Classification Matrix)

Raw disagreement between SKJS and TScert is an **input to triage**, not an automatic verdict:

| SKJS verdict | `tscert` verdict | Interpretation | Next step |
| --- | --- | --- | --- |
| **Accepts** | `verified` | Both accept | No action (still check against `tsc --strict` and JS semantics for new features). |
| **Rejects** | `unverified` (`phase: search`) | Both reject | No action. |
| **Accepts** | `unverified` (`phase: search`) | **Soundness-audit candidate** (highest priority) | Try to construct a concrete Node.js runtime counterexample. If unsound, file/fix the SKJS soundness hole (or document in `typescript-soundness-holes.md`). If sound in JS/SKJS, baseline as `tscert-incomplete` / `tscert-requires-annotation` or `different-sound-discipline`. |
| **Rejects** | `verified` | **Over-strictness / model-gap candidate** | First check whether the program is actually safe in JS (not a TScert TCB/model blind spot). If genuinely safe, classify as `intentional-skjs-rule` (cite [skjs-rules.md](../skjs-rules.md)) or `skjs-precision-gap`. |
| Any | `unsupported` (`phase: source` / `proposal`) | Out of TScert's fragment | Ignore (e.g., `any`, getters/setters, computed class keys, `__SKJS_show*` intrinsics). |
| Any | `exhausted` / `error` (timeout) | Inconclusive | Record as timeout; ignore. |

### Baseline Manifest Design (for Future Corpus Runs)

When corpus sweeps are added in Phase 2, store a sorted JSON manifest (e.g., `tests/tscert-baseline.json`) keyed by relative file path (or `file::unit`):

```json
{
  "tscert_version": "1.1.0",
  "entries": {
    "tests/expect-error/example.ts": {
      "skjs": "accept",
      "tscert": "unverified",
      "category": "tscert-requires-annotation",
      "reason": "Loop bounds safe under SKJS rule; TScert requires @requires annotation"
    }
  }
}
```

Suggested categories:

- `tscert-requires-annotation` — safe program needing TScert-only annotations (`@requires`, `Modifies`, etc.) or refactoring (`const` hoisting, `for` loops).
- `different-sound-discipline` — both checkers are sound via incompatible type rules.
- `tscert-model-gap` — TScert accepts a program that is actually unsound in real JS/Node.js (TCB or stdlib overlay gap), which SKJS intentionally rejects.
- `intentional-skjs-rule` — genuinely safe JS rejected by a documented SKJS subset rule in [skjs-rules.md](../skjs-rules.md).
- `known-skjs-soundness-hole` — confirmed unsoundness that SKJS still accepts (linked to [typescript-soundness-holes.md](typescript-soundness-holes.md) or an issue).
- `skjs-precision-gap` — safe program SKJS rejects due to an unimplemented feature or over-strict check.

## Architecture, Environment & Caveats

### CLI & Output

```sh
# Verify one file (exit 0 = verified, 1 = unverified/unsupported/error, 2 = usage)
tscert path/to/file.ts --project path/to/dir

# Verify multiple files in one session (one JSON verdict line per file)
tscert --batch file1.ts file2.ts --project path/to/dir
```

Key environment variables:

- `TSCERT_STAGE_STORE=<dir|off>` — content-addressed cache directory (default `~/.cache/tscert/stages`); persist this locally and in CI cache to keep repeat runs fast.
- `TSCERT_STEP_LIMIT=<seconds>` — per-stage timeout (default `60`; lower to e.g. `30` for batch corpus sweeps).

### Platform & Packaging Considerations

- **Runtime requirements**: Native binaries are published for **Apple Silicon macOS** and **Linux x64** (Linux requires Bubblewrap / unprivileged user namespaces). Upstream pins Node `26.13.0` (`.nvmrc`).
- **CI host choice**: CircleCI's `skiplabs/skip:latest` Docker executor is a poor fit (Node version and unprivileged user namespaces / `bwrap`). Run any future CI sweep on **GitHub Actions `ubuntu-latest`** (which supports `bwrap` and `actions/setup-node`) — comparing TScert verdicts against SKJS's checked-in annotations (`@skjs-expect-error` / `@ts-expect-error`) or a built `skjs` binary artifact.
- **Installation**: `@cristianoc/tscert` is published on npm, and standalone tarballs (`tscert-<ver>-darwin-arm64.tgz`, `tscert-<ver>-linux-x64.tgz`) are attached to [GitHub Releases](https://github.com/cristianoc/TScert/releases). Environments behind package cooldown policies (such as Socket Firewall) may temporarily hold back newly published npm versions; use a pinned version in an isolated `devtools/tscert/` directory (not the root `package.json`, so `make fmt` and contributors who don't run TScert stay unaffected) or install from the pinned release tarball.
- **Corpus filtering for `tests/expect-error/*.ts`**: Many files mix positive and negative functions in one file, contain parse-error fixtures (`*-prettier-ignore.ts`), or use SKJS-only intrinsics (`__SKJS_show*`). Any automated runner must skip parse-error/intrinsic files and inspect per-unit `units[]` verdicts rather than only file-level exit codes.
- **License note**: `cristianoc/TScert` is licensed under the **NON-AI MIT License** (MIT terms excluding use in training or improving ML systems/datasets, with TDM rights reserved). Running the CLI as a static-analysis tool in local dev or CI is distinct from model training, but TScert's source code and artifacts must not be ingested into training datasets.

## Phased Rollout

### Phase 1 — Local Dev & Agent Workflow (Current)

- Document TScert in [AGENTS.md](../AGENTS.md), [docs/testing.md](testing.md), and this guide as an **advisory, model-based soundness guideline** alongside `tsc@5.7.3` and `tsc@7`.
- When adding tooling in Phase 1b: add an isolated `devtools/tscert/` wrapper and `Makefile` target (`make tscert-file FILE=tmp.ts`) pinned to a specific TScert release, then run a one-time manual audit of [typescript-soundness-holes.md](typescript-soundness-holes.md) and `examples/src/*.ts` to calibrate signal-to-noise.

### Phase 2 — Corpus Runner & Advisory Nightly CI

- Add `devtools/run-tscert.mjs` + `tests/tscert-baseline.json` covering `examples/src/*.ts`, `generated-examples/*/`, and eligible `tests/expect-error/*.ts` files.
- Add a **scheduled nightly GitHub Actions workflow** (`ubuntu-latest`, Node 26.13.0, `bwrap`, `TSCERT_STAGE_STORE` cached) that runs `--batch`, diffs against `tests/tscert-baseline.json`, and publishes a markdown summary artifact.
- Leave `.circleci/config.yml` (`ci/circleci: build`) untouched.

### Phase 3 — Advisory PR Signal & Ongoing Triage

- Add a **non-blocking** GitHub Actions PR job that runs TScert only on modified `.ts` files in `examples/`, `generated-examples/`, and `tests/expect-error/`, reporting newly introduced disagreements as an informational summary.
- Maintain a lightweight triage cadence: investigate new `SKJS=accept, tscert=unverified` entries with concrete Node.js repros; file/fix confirmed soundness holes and record verified non-bugs in `tests/tscert-baseline.json`.
