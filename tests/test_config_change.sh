#!/bin/bash
# Test suite for config changes against a persistent cache.
# The effective checker config is a tracked SKStore input (src/Config.sk):
# a --data run with different CLI/tsconfig options must recompute affected
# results instead of serving ones cached under the old config.
set -euo pipefail

SKJS="${SKJS:-./target/host/dev/skjs}"
SKJS_ABS="$(realpath "$SKJS")"
TMPDIR="$(mktemp -d)"
CACHE="$TMPDIR/cache"
STUBS="./import-stubs"

trap 'rm -rf "$TMPDIR"' EXIT

successes=0
failures=0

OK=$'\033[32m[OK]\033[0m'
FAIL=$'\033[31m[FAIL]\033[0m'

# Run a check and capture stderr (diagnostics). Never fails the script:
# type errors are expected output here.
# Usage: run_check <extra-args...>
run_check() {
  {
    "$SKJS" check --keep-going --import-stubs "$STUBS" "$@" \
      "$TMPDIR/cond.ts" >/dev/null
  } 2>&1 || true
}

# Assert that diagnostics contain a string.
# Usage: expect_contains <test_name> <needle> <output>
expect_contains() {
  local test_name="$1"
  local needle="$2"
  local output="$3"
  if echo "$output" | grep -qF -- "$needle"; then
    echo "$OK ConfigChange $test_name"
    successes=$((successes + 1))
  else
    echo "$FAIL ConfigChange $test_name"
    echo "  expected diagnostics to contain: $needle"
    echo "  got:"
    echo "    ${output//$'\n'/$'\n'    }"
    failures=$((failures + 1))
  fi
}

# A number condition: diagnosed differently by truthiness modes.
# Default ("safe"): "A condition is expected to be of type boolean or a type
# with a single falsy value". Boolean mode: "A condition must be of type
# 'boolean'".
cat > "$TMPDIR/cond.ts" <<'EOF'
function f(n: number): string {
  if (n) {
    return "y";
  }
  return "n";
}
EOF

SAFE_MSG="A condition is expected to be of type boolean"
BOOL_MSG="A condition must be of type 'boolean'"

# Prime the cache under the default truthiness mode.
out=$(run_check --init "$CACHE")
expect_contains "initDefaultTruthiness" "$SAFE_MSG" "$out"

# A --data run with a different truthiness must recompute under the new
# mode, not serve the cached safe-mode diagnostic.
out=$(run_check --data "$CACHE" --truthiness=boolean)
expect_contains "dataRunSeesNewTruthiness" "$BOOL_MSG" "$out"

# And switching back must restore the original diagnostic.
out=$(run_check --data "$CACHE")
expect_contains "dataRunSeesRestoredTruthiness" "$SAFE_MSG" "$out"

expect_not_contains() {
  local test_name="$1"
  local needle="$2"
  local output="$3"
  if echo "$output" | grep -qF -- "$needle"; then
    echo "$FAIL ConfigChange $test_name"
    echo "  expected diagnostics NOT to contain: $needle"
    echo "  got:"
    echo "    ${output//$'\n'/$'\n'    }"
    failures=$((failures + 1))
  else
    echo "$OK ConfigChange $test_name"
    successes=$((successes + 1))
  fi
}

# Sub-flag CLI change against persistent cache: `--allow-var` accepts
# function-body `var` that default mode rejects with `no-var`.
cat > "$TMPDIR/var.ts" <<'EOF'
function g(): void {
  var x = 1;
  x = 2;
}
EOF

CACHE_VAR="$TMPDIR/cache-var"
VAR_MSG="Unexpected 'var'; use 'let' or 'const' instead"

run_check_var() {
  {
    "$SKJS" check --keep-going --import-stubs "$STUBS" "$@" \
      "$TMPDIR/var.ts" >/dev/null
  } 2>&1 || true
}

out=$(run_check_var --init "$CACHE_VAR")
expect_contains "initDefaultRejectsVar" "$VAR_MSG" "$out"

out=$(run_check_var --data "$CACHE_VAR" --allow-var)
if [ -z "$out" ]; then
  echo "$OK ConfigChange dataRunAllowVarAcceptsVar"
  successes=$((successes + 1))
else
  echo "$FAIL ConfigChange dataRunAllowVarAcceptsVar"
  echo "  expected no diagnostics, got:"
  echo "    ${out//$'\n'/$'\n'    }"
  failures=$((failures + 1))
fi

out=$(run_check_var --data "$CACHE_VAR")
expect_contains "dataRunRestoredRejectsVar" "$VAR_MSG" "$out"
# Test exemptConstantRechecks flag across --data cache runs.
cat > "$TMPDIR/const_recheck.ts" <<'EOF'
const B = "b";
function f(x: "a" | "b"): string {
  if (x === "a") {
    return "first";
  } else if (x === B) {
    return "second";
  }
  return "";
}
EOF

RECHECK_MSG="always true because the operands always hold the same single value"
RECHECK_CACHE="$TMPDIR/recheck-cache"

run_recheck() {
  {
    "$SKJS" check --keep-going --import-stubs "$STUBS" "$@" \
      "$TMPDIR/const_recheck.ts" >/dev/null
  } 2>&1 || true
}

out=$(run_recheck --init "$RECHECK_CACHE")
expect_contains "initDefaultConstantRecheck" "$RECHECK_MSG" "$out"

out=$(run_recheck --data "$RECHECK_CACHE" --exempt-constant-rechecks)
expect_not_contains "dataRunSeesExemptConstantRechecks" "$RECHECK_MSG" "$out"

out=$(run_recheck --data "$RECHECK_CACHE")
expect_contains "dataRunSeesRestoredConstantRecheck" "$RECHECK_MSG" "$out"

# Test strictBrandOwnership flag across --data cache runs.
BRAND_DIR="$TMPDIR/brand-ownership"
mkdir -p "$BRAND_DIR/user" "$BRAND_DIR/other"
cat > "$BRAND_DIR/user/types.ts" <<'EOF'
export type UserId = string & { readonly __brand: "UserId" };
export function makeUserId(s: string): UserId {
  return s as UserId;
}
EOF
cat > "$BRAND_DIR/user/parse.ts" <<'EOF'
import type { UserId } from "./types.js";
export function parseInSameDir(s: string): UserId {
  return s as UserId;
}
EOF
cat > "$BRAND_DIR/other/consumer.ts" <<'EOF'
import type { UserId } from "../user/types.js";
export function forge(s: string): UserId {
  return s as UserId;
}
EOF

BRAND_FILE_MSG="Cannot cast to branded type 'UserId' outside its defining file"
BRAND_DIR_MSG="Cannot cast to branded type 'UserId' outside its defining directory"
BRAND_CACHE="$TMPDIR/brand-cache"

run_brand() {
  {
    "$SKJS" check --keep-going --import-stubs "$STUBS" "$@" \
      "$BRAND_DIR/user/types.ts" "$BRAND_DIR/user/parse.ts" "$BRAND_DIR/other/consumer.ts" >/dev/null
  } 2>&1 || true
}

out=$(run_brand --init "$BRAND_CACHE")
expect_not_contains "initDefaultBrandOwnership" "$BRAND_FILE_MSG" "$out"

out=$(run_brand --data "$BRAND_CACHE" --strict-brand-ownership=file)
expect_contains "dataRunSeesStrictBrandOwnershipFile" "$BRAND_FILE_MSG" "$out"

out=$(run_brand --data "$BRAND_CACHE" --strict-brand-ownership=directory)
expect_contains "dataRunSeesStrictBrandOwnershipDirRejectsOtherDir" "$BRAND_DIR_MSG" "$out"
expect_not_contains "dataRunSeesStrictBrandOwnershipDirAllowsSameDir" "parse.ts" "$out"

out=$(run_brand --data "$BRAND_CACHE")
expect_not_contains "dataRunSeesRestoredBrandOwnership" "$BRAND_FILE_MSG" "$out"

# Layered --import-stubs directories (e.g. builtins + project node_modules)
# work without warning, and omitting --import-stubs when node_modules/ exists
# in the project root includes a suggestion mentioning --import-stubs ./node_modules.
STUBS_ABS="$(realpath "$STUBS")"
LAYER_DIR="$TMPDIR/layered"
mkdir -p "$LAYER_DIR/node_modules/greet-pkg"
cat > "$LAYER_DIR/node_modules/greet-pkg/index.d.ts" <<'EOF'
export declare function hello(name: string): string;
EOF
cat > "$LAYER_DIR/app.ts" <<'EOF'
import { hello } from "greet-pkg";
function use(): string {
  return hello("world");
}
EOF

layer_out=$("$SKJS" check --import-stubs "$STUBS_ABS" \
  --import-stubs "$LAYER_DIR/node_modules" "$LAYER_DIR/app.ts" 2>&1)
if [ -z "$layer_out" ]; then
  echo "$OK ConfigChange layeredImportStubsQuiet"
  successes=$((successes + 1))
else
  echo "$FAIL ConfigChange layeredImportStubsQuiet"
  echo "  expected empty stderr for layered --import-stubs, got: $layer_out"
  failures=$((failures + 1))
fi

missing_nm_out=$(
  cd "$LAYER_DIR"
  "$SKJS_ABS" check "$LAYER_DIR/app.ts" 2>&1 || true
)
expect_contains "missingImportStubsRequiresFlag" \
  "--import-stubs is required" "$missing_nm_out"
expect_contains "missingImportStubsNodeModulesHint" \
  "--import-stubs ./node_modules" "$missing_nm_out"

NO_NM_DIR="$TMPDIR/no-nm"
mkdir -p "$NO_NM_DIR"
cat > "$NO_NM_DIR/app.ts" <<'EOF'
export const ok: number = 1;
EOF
missing_plain_out=$(
  cd "$NO_NM_DIR"
  "$SKJS_ABS" check "$NO_NM_DIR/app.ts" 2>&1 || true
)
if [ "$missing_plain_out" = "--import-stubs is required" ]; then
  echo "$OK ConfigChange missingImportStubsNoNodeModulesPlain"
  successes=$((successes + 1))
else
  echo "$FAIL ConfigChange missingImportStubsNoNodeModulesPlain"
  echo "  expected exact '--import-stubs is required', got: $missing_plain_out"
  failures=$((failures + 1))
fi

# Overlapping package across layered --import-stubs directories: first match wins.
OVERLAP_DIR="$TMPDIR/overlap"
OVERRIDE_STUBS="$TMPDIR/override-stubs"
BASE_STUBS="$TMPDIR/base-stubs"
mkdir -p "$OVERLAP_DIR" "$OVERRIDE_STUBS/greet-pkg" "$BASE_STUBS/greet-pkg"
cat > "$OVERRIDE_STUBS/greet-pkg/index.d.ts" <<'EOF'
export declare function hello(): "override";
EOF
cat > "$BASE_STUBS/greet-pkg/index.d.ts" <<'EOF'
export declare function hello(): "base";
EOF
cat > "$OVERLAP_DIR/app.ts" <<'EOF'
import { hello } from "greet-pkg";
function use(): "override" {
  return hello();
}
EOF
overlap_out=$("$SKJS" check --import-stubs "$STUBS_ABS" \
  --import-stubs "$OVERRIDE_STUBS" \
  --import-stubs "$BASE_STUBS" \
  "$OVERLAP_DIR/app.ts" 2>&1)
if [ -z "$overlap_out" ]; then
  echo "$OK ConfigChange layeredOverlappingStubsFirstMatchWins"
  successes=$((successes + 1))
else
  echo "$FAIL ConfigChange layeredOverlappingStubsFirstMatchWins"
  echo "  expected empty output for first-match-wins override, got: $overlap_out"
  failures=$((failures + 1))
fi

# Project with rootDir: "./src" and node_modules/ at the tsconfig directory.
ROOTDIR_PROJ="$TMPDIR/rootdir-proj"
mkdir -p "$ROOTDIR_PROJ/node_modules/foo" \
  "$ROOTDIR_PROJ/node_modules/@types/auto-root" \
  "$ROOTDIR_PROJ/src"
cat > "$ROOTDIR_PROJ/tsconfig.json" <<'EOF'
{
  "compilerOptions": {
    "exactOptionalPropertyTypes": true,
    "strict": true,
    "target": "ES2020",
    "rootDir": "./src"
  },
  "include": ["src/**/*.ts"]
}
EOF
cat > "$ROOTDIR_PROJ/node_modules/foo/index.d.ts" <<'EOF'
export declare function greet(): string;
EOF
cat > "$ROOTDIR_PROJ/node_modules/@types/auto-root/index.d.ts" <<'EOF'
declare const AUTO_FROM_ROOT: string;
EOF
cat > "$ROOTDIR_PROJ/src/app.ts" <<'EOF'
import { greet } from "foo";
export function useBoth(): [string, string] {
  return [greet(), AUTO_FROM_ROOT];
}
EOF

# Walking reaches <configDir>/node_modules, default typeRoots resolves
# <configDir>/node_modules/@types, and missing --import-stubs emits the hint.
rootdir_out=$("$SKJS_ABS" check -p "$ROOTDIR_PROJ" --keep-going \
  --import-stubs "$STUBS_ABS" 2>&1 || true)
if [ -z "$rootdir_out" ]; then
  echo "$OK ConfigChange rootDirResolvesNodeModulesAndTypeRoots"
  successes=$((successes + 1))
else
  echo "$FAIL ConfigChange rootDirResolvesNodeModulesAndTypeRoots"
  echo "  expected no diagnostics, got:"
  echo "    ${rootdir_out//$'\n'/$'\n'    }"
  failures=$((failures + 1))
fi

rootdir_missing_stubs=$("$SKJS_ABS" check -p "$ROOTDIR_PROJ" 2>&1 || true)
expect_contains "rootDirMissingStubsHint" \
  "--import-stubs ./node_modules" "$rootdir_missing_stubs"

# allowUnreachableCode: toggling --allow-unreachable-code against a persisted
# cache must recompute TS7027 diagnostics instead of serving stale ones.
cat > "$TMPDIR/unreachable.ts" <<'EOF'
function g(): number {
  return 1;
  return 2;
}
EOF

CACHE_UNREACH="$TMPDIR/cache-unreachable"
UNREACH_MSG="Unreachable code detected"

run_unreach() {
  {
    "$SKJS" check --keep-going --import-stubs "$STUBS" "$@" \
      "$TMPDIR/unreachable.ts" >/dev/null
  } 2>&1 || true
}

out=$(run_unreach --init "$CACHE_UNREACH")
expect_contains "initDefaultUnreachable" "$UNREACH_MSG" "$out"

out=$(run_unreach --data "$CACHE_UNREACH" --allow-unreachable-code)
expect_not_contains "dataRunAllowUnreachableCode" "$UNREACH_MSG" "$out"

out=$(run_unreach --data "$CACHE_UNREACH")
expect_contains "dataRunRestoredUnreachable" "$UNREACH_MSG" "$out"

total=$((successes + failures))
echo "Failures: $failures, successes: $successes (total: $total)"
if [ "$failures" -gt 0 ]; then
  exit 1
fi
