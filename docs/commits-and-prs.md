# Commits and Pull Requests

## Commit Requirements

- Every commit must pass formatting (`make fmt`) and tests (`make test-in-docker`).
- **One logical change per commit** — never bundle two concerns (fix vs. feature, refactor vs. behavior change, infrastructure vs. consumer). An "and", "also", or ";" in the subject — or a bulleted list of distinct items in the commit message or PR description — is a red flag; if items are independent or a reviewer could approve one and reject another, split them into separate commits (each with its own pinning test first) or separate PRs rather than squashing them together.
- **Version bump**: Bump the semver `version` in `Skargo.toml` in every code PR (patch = bug fix, minor = feature/behavior change, major = breaking) as part of the PR, not a separate release commit. (Pure docs-only PRs under `docs/` or root `*.md` do not need to touch `Skargo.toml` — touching it triggers a full CI build instead of the docs-only fast path.)

## Commit Ordering

1. **Pinning test commit first (never same-commit with the fix).** Every behavior change — especially every fix — starts with a pinning test in its **own** commit demonstrating the current (pre-change) behavior (annotated with the pre-change `@skjs-expect-error`, or unannotated if currently accepted). The code commit then flips the annotations, making the diff self-explanatory while every commit stays green. Sole exception: the pre-change test crashes the test runner itself (then test and fix may share a commit, with a comment explaining why).
2. **Fixes and infrastructure before dependent features.** Commit fixes/refactors/infrastructure before the feature that builds on them so each commit is self-contained and reviewable in order.

## AI Disclosure

Never mask AI assistance. When AI wrote or co-wrote a change:

- Add a `Co-Authored-By` trailer naming provider, model, version, and (only when actually known — never guess) effort/reasoning setting:

  ```text
  Co-Authored-By: Claude Fable 5 (Anthropic claude-fable-5[1m], effort high) <noreply@anthropic.com>
  ```

- Report the model/settings in effect **when the code was written** (not when later rebased/split/committed). Use one trailer per contributing AI.
- Disclose AI assistance in PR descriptions the same way.

## Documentation & PR Descriptions

- Update `skjs-rules.md` (and `docs/typescript-soundness-holes.md` when relevant) in the same commit or PR when changing what SKJS accepts or rejects. Only document differences from standard TypeScript, with concrete examples.
- Register every new `SKJSCode(NNNN)` in [docs/error-codes.md](error-codes.md) at `max + 1` in its range (never backfill gaps) in the same commit or PR.
- Keep PR descriptions concise: summary and motivation only — don't enumerate every changed file.

## Rebasing onto `main`

- **Check for `SKJSCode(...)` collisions**: Whenever rebasing a PR that introduces a new `SKJSCode(NNNN)`, check both [docs/error-codes.md](error-codes.md) (which will normally show a git conflict if `main` also appended to the same range) and `git grep "SKJSCode(NNNN)" origin/main -- src/`. If `origin/main` claimed the same number, keep `main`'s entry and renumber the PR's code to the new `max + 1` across `src/`, comments, tests, `skjs-rules.md`, `docs/error-codes.md`, and the commit message before pushing.
