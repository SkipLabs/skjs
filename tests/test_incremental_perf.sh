#!/usr/bin/env bash
# Performance regression test for incremental type-checking (issue #1034).
#
# Primes a persistent SKStore cache on a multi-file fixture, then measures
# incremental `--data` runs for:
#   1. warm no-op re-check
#   2. single function-body edit (should stay on the fast path)
#   3. leading comment inserted above a shared types.ts (must not trigger a
#      full re-check of dependent files; regression guard for #1031)
#
# Each run asserts BOTH:
#   - exact incremental recomputation set (via __SKJS_show markers, so a loss
#     of incrementality is caught deterministically even on fast hardware where
#     a full re-check fits inside the wall-clock budget), and
#   - wall-clock latency <= SKJS_PERF_BUDGET_MS (default 2000 ms), so a raw
#     slowdown on the incremental path cannot pass `make test` unnoticed.
#
# Environment:
#   SKJS                  path to skjs binary (default: ./target/host/dev/skjs,
#                         matching the other tests/test_*.sh scripts; falls back
#                         to ./target/host/release/skjs if dev is absent)
#   STUBS                 path to import-stubs dir (default: ./import-stubs)
#   SKJS_PERF_BUDGET_MS   max allowed latency in ms for each incremental check
#                         (default: 2000)
#   SKJS_PERF_MODULES     number of synthetic consumer modules (default: 20)
set -euo pipefail

if [ -n "${SKJS:-}" ]; then
  SKJS_BIN="$SKJS"
elif [ -x "./target/host/dev/skjs" ]; then
  SKJS_BIN="./target/host/dev/skjs"
elif [ -x "./target/host/release/skjs" ]; then
  SKJS_BIN="./target/host/release/skjs"
else
  SKJS_BIN="./target/host/dev/skjs"
fi

BUDGET_MS="${SKJS_PERF_BUDGET_MS:-2000}"
NUM_MODULES="${SKJS_PERF_MODULES:-20}"
STUBS="${STUBS:-./import-stubs}"

if ! [[ "$BUDGET_MS" =~ ^[1-9][0-9]*$ ]]; then
  echo "ERROR: SKJS_PERF_BUDGET_MS must be a positive integer (got '$BUDGET_MS')" >&2
  exit 2
fi

if ! [[ "$NUM_MODULES" =~ ^[1-9][0-9]*$ ]]; then
  echo "ERROR: SKJS_PERF_MODULES must be a positive integer (got '$NUM_MODULES')" >&2
  exit 2
fi

if [ ! -x "$SKJS_BIN" ]; then
  echo "ERROR: skjs binary not found or not executable: $SKJS_BIN" >&2
  exit 2
fi

if [ ! -d "$STUBS" ]; then
  echo "ERROR: import-stubs directory not found: $STUBS" >&2
  exit 2
fi

WORKDIR="$(mktemp -d)"
CACHE="$WORKDIR/cache"
SRC="$WORKDIR/src"

trap 'rm -rf "$WORKDIR"' EXIT

successes=0
failures=0

OK=$'\033[32m[OK]\033[0m'
FAIL=$'\033[31m[FAIL]\033[0m'

# Portable millisecond timestamp (GNU date %s%3N, fallback to node/python3).
now_ms() {
  local ts
  ts="$(date +%s%3N 2>/dev/null || true)"
  if [[ "$ts" =~ ^[0-9]+$ ]]; then
    printf '%s\n' "$ts"
  elif command -v node >/dev/null 2>&1; then
    node -e 'process.stdout.write(String(Date.now()))'
  elif command -v python3 >/dev/null 2>&1; then
    python3 -c 'import time; print(int(time.time() * 1000))'
  else
    echo "ERROR: need GNU date (%s%3N), node, or python3 for millisecond timing" >&2
    exit 2
  fi
}

# Report which binary and compiled build profile are under test.
SKJS_PROFILE="$(
  "$SKJS_BIN" --version --verbose 2>/dev/null \
    | awk '/^profile:/ && !seen { print $2; seen = 1 }'
)"
echo "IncrementalPerf: binary=${SKJS_BIN} profile=${SKJS_PROFILE:-unknown} modules=${NUM_MODULES} budget=${BUDGET_MS}ms"

# Build a clean multi-file TypeScript fixture with a shared types.ts and
# NUM_MODULES consumer modules importing from it. Each module emits one
# __SKJS_show marker when its scoreItem function is type-checked.
mkdir -p "$SRC"
cat > "$SRC/types.ts" <<'EOF'
export type RecordId = string;
export type Status = "active" | "inactive" | "pending";
export type Item = {
  readonly id: RecordId;
  readonly name: string;
  readonly count: number;
  readonly status: Status;
  readonly tags: readonly string[];
};
export type Summary = {
  readonly total: number;
  readonly active: number;
  readonly label: string;
};
EOF

FILES=("$SRC/types.ts")
ALL_MARKERS=""
for i in $(seq 1 "$NUM_MODULES"); do
  mod="$SRC/mod_${i}.ts"
  cat > "$mod" <<EOF
import type { Item, Status, Summary } from "./types.js";

export interface Module${i}Config {
  readonly prefix: string;
  readonly limit: number;
}

export function scoreItem${i}(item: Item, cfg: Module${i}Config): number {
  __SKJS_show("mod_${i}");
  let base: number = item.count;
  if (item.status === "active") {
    base = base + cfg.limit;
  } else if (item.status === "pending") {
    base = base + 1;
  }
  return base;
}

export function summarize${i}(
  items: readonly Item[],
  cfg: Module${i}Config,
): Summary {
  let total: number = 0;
  let active: number = 0;
  for (let idx = 0; idx < items.length; idx = idx + 1) {
    const it = items[idx];
    if (it !== undefined) {
      total = total + scoreItem${i}(it, cfg);
      if (it.status === "active") {
        active = active + 1;
      }
    }
  }
  return { total, active, label: cfg.prefix };
}

export function formatStatus${i}(s: Status): string {
  switch (s) {
    case "active":
      return "A";
    case "inactive":
      return "I";
    case "pending":
      return "P";
  }
}
EOF
  FILES+=("$mod")
  if [ -z "$ALL_MARKERS" ]; then
    ALL_MARKERS="\"mod_${i}\""
  else
    ALL_MARKERS="${ALL_MARKERS}"$'\n'"\"mod_${i}\""
  fi
done

sort_lines() {
  if [ -z "$1" ]; then
    printf ''
  else
    printf '%s\n' "$1" | sed '/^[[:space:]]*$/d' | LC_ALL=C sort
  fi
}

# Measure a check run and assert:
#   1. exit code == 0
#   2. exact set of re-checked module markers
#   3. elapsed_ms <= max_ms (when max_ms > 0)
# Usage: check_timed <test_name> <--init|--data> <max_ms> <expected_markers>
check_timed() {
  local test_name="$1"
  local mode="$2"
  local max_ms="$3"
  local expected_markers="$4"
  local start_ms end_ms elapsed_ms rc output expected_sorted actual_sorted

  start_ms="$(now_ms)"
  set +e
  output="$("$SKJS_BIN" check --allow-internal-names "$mode" "$CACHE" --import-stubs "$STUBS" "${FILES[@]}" 2>&1)"
  rc=$?
  set -e
  end_ms="$(now_ms)"
  elapsed_ms=$((end_ms - start_ms))

  if [ "$rc" -ne 0 ]; then
    echo "$FAIL IncrementalPerf $test_name (exit=$rc, ${elapsed_ms}ms)"
    printf '%s\n' "$output" | head -n 20 | sed 's/^/  /'
    failures=$((failures + 1))
    return
  fi

  expected_sorted="$(sort_lines "$expected_markers")"
  actual_sorted="$(sort_lines "$output")"
  if [ "$expected_sorted" != "$actual_sorted" ]; then
    echo "$FAIL IncrementalPerf $test_name (unexpected recomputation, ${elapsed_ms}ms)"
    echo "  expected markers: $(printf '%s' "$expected_sorted" | tr '\n' ' ')"
    echo "  actual markers:   $(printf '%s' "$actual_sorted" | tr '\n' ' ')"
    failures=$((failures + 1))
    return
  fi

  if [ "$max_ms" -gt 0 ] && [ "$elapsed_ms" -gt "$max_ms" ]; then
    echo "$FAIL IncrementalPerf $test_name (${elapsed_ms}ms > budget ${max_ms}ms)"
    failures=$((failures + 1))
    return
  fi

  if [ "$max_ms" -gt 0 ]; then
    echo "$OK IncrementalPerf $test_name (${elapsed_ms}ms <= ${max_ms}ms)"
  else
    echo "$OK IncrementalPerf $test_name (${elapsed_ms}ms, cold init)"
  fi
  successes=$((successes + 1))
}

# 1. Cold check to prime the cache (not latency-gated; verifies all modules checked).
check_timed "coldInit" --init 0 "$ALL_MARKERS"
if [ "$failures" -gt 0 ]; then
  total=$((successes + failures))
  echo "Failures: $failures, successes: $successes (total: $total)"
  exit 1
fi

# 2. Warm no-op check (zero modules recomputed).
check_timed "warmNoop" --data "$BUDGET_MS" ""

# 3. Single function-body edit in one consumer module (only mod_1 recomputed).
sed -i.bak 's/base = base + 1;/base = base + 2;/' "$SRC/mod_1.ts"
rm -f "$SRC/mod_1.ts.bak"
if ! grep -qF 'base = base + 2;' "$SRC/mod_1.ts"; then
  echo "ERROR: fixture edit did not modify $SRC/mod_1.ts" >&2
  exit 2
fi
check_timed "singleBodyEdit" --data "$BUDGET_MS" '"mod_1"'

# 4. Leading comment inserted at top of shared types.ts (shifts line numbers
#    of exported type aliases without changing their meaning; zero consumer
#    modules recomputed — regression guard for #1031).
{
  printf '// leading comment shifting exported type aliases\n'
  cat "$SRC/types.ts"
} > "$SRC/types.ts.new"
mv "$SRC/types.ts.new" "$SRC/types.ts"
check_timed "commentAboveTypesAlias" --data "$BUDGET_MS" ""

total=$((successes + failures))
echo "Failures: $failures, successes: $successes (total: $total)"
if [ "$failures" -gt 0 ]; then
  exit 1
fi
