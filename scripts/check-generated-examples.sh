#!/usr/bin/env bash
#
# Reproducible checker for generated examples.
# Runs BOTH:
# - TypeScript compiler (tsc --noEmit) with pinned TypeScript version
# - SKJS checker (skjs check)
#
# Intended usage (inside Skip Docker image):
#   ./scripts/check-generated-examples.sh
#
# Optional environment variables:
# - TS_VERSION: TypeScript version for npx (default: 5.7.3)
# - OUT_DIR: output directory for reports (default: ./.generated-examples-check)
# - PROJECT_ROOT: repo root (default: current working directory)
# - CLEAN: if set to 1, remove OUT_DIR before running (same as --clean)
# - SKJS_PROFILE: build profile to use when SKJS_BIN is not set: release (default) or dev
# - SKJS_BIN: explicit path to skjs binary (overrides SKJS_PROFILE)
# - BASELINE_TSV: path to a previous summary.tsv to compare skjs_ms against
# - MAX_REGRESSION_PCT: max allowed percentage slowdown vs BASELINE_TSV (default: 50)
# - MIN_REGRESSION_MS: ignore regressions smaller than this many ms (default: 200)
#
set -u -o pipefail

usage() {
  cat <<'EOF'
Usage:
  ./scripts/check-generated-examples.sh [--clean]
  ./scripts/check-generated-examples.sh --selftest

Options:
  --clean     Remove the output directory (OUT_DIR) before running.
  --selftest  Run offline unit tests for profile detection and baseline gating.

Environment:
  TS_VERSION          TypeScript version for npx (default: 5.7.3)
  OUT_DIR             Output directory for reports (default: ./.generated-examples-check)
  PROJECT_ROOT        Repo root (default: current working directory)
  CLEAN               If set to 1, same as --clean
  ONLY_PROJECT        If set, check only that project directory (e.g. generated-examples/counter)
  SKJS_PROFILE        Build profile when SKJS_BIN is unset: release (default) or dev
  SKJS_BIN            Explicit path to skjs binary (overrides SKJS_PROFILE)
  BASELINE_TSV        Optional baseline summary.tsv to gate skjs_ms regressions against
  MAX_REGRESSION_PCT  Max allowed slowdown vs BASELINE_TSV in percent (default: 50)
  MIN_REGRESSION_MS   Minimum absolute slowdown in ms to flag a regression (default: 200)
EOF
}

# Detect the compiled build profile of an skjs binary.
# Queries `<bin> --version --verbose` first (reads SKJS_BUILD_PROFILE baked in
# by build.sk), then falls back to path pattern matching, then `$fallback`.
detect_skjs_profile() {
  local bin="$1"
  local fallback="$2"
  if [[ -x "${bin}" ]]; then
    local ver_profile
    ver_profile="$(
      "${bin}" --version --verbose 2>/dev/null \
        | awk '/^profile:/ && !seen { print $2; seen = 1 }'
    )"
    case "${ver_profile}" in
      release|dev)
        printf '%s\n' "${ver_profile}"
        return 0
        ;;
    esac
  fi
  case "${bin}" in
    target/host/release/*|*/target/host/release/*) printf 'release\n' ;;
    target/host/dev/*|*/target/host/dev/*)         printf 'dev\n' ;;
    *)                                             printf '%s\n' "${fallback}" ;;
  esac
}

# Validate baseline and threshold arguments before cleaning OUT_DIR or running
# benchmarks, so misconfigurations fail fast and --clean cannot delete BASELINE_TSV.
validate_baseline_args() {
  local baseline_tsv="$1"
  local out_dir="$2"
  local clean_flag="$3"
  local max_pct="$4"
  local min_ms="$5"

  node - "${baseline_tsv}" "${out_dir}" "${clean_flag}" "${max_pct}" "${min_ms}" <<'NODE'
const fs = require('fs');
const path = require('path');

const [,, baselinePath, outDir, cleanFlag, maxPctRaw, minMsRaw] = process.argv;

function parseNonNegFinite(name, raw) {
  if (raw === undefined || raw.trim() === '' || !Number.isFinite(Number(raw)) || Number(raw) < 0) {
    console.error(`ERROR: ${name} must be a non-negative number (got '${raw}')`);
    process.exit(2);
  }
  return Number(raw);
}

// Resolve symlinks on the deepest existing ancestor so paths compare cleanly
// on platforms where /tmp or /var is a symlink even before OUT_DIR exists.
function resolveReal(p) {
  const abs = path.resolve(p);
  const tail = [];
  let cur = abs;
  while (!fs.existsSync(cur)) {
    const parent = path.dirname(cur);
    if (parent === cur) return abs;
    tail.unshift(path.basename(cur));
    cur = parent;
  }
  return path.join(fs.realpathSync(cur), ...tail);
}

parseNonNegFinite('MAX_REGRESSION_PCT', maxPctRaw);
parseNonNegFinite('MIN_REGRESSION_MS', minMsRaw);

if (!baselinePath) process.exit(0);

let st;
try {
  st = fs.statSync(baselinePath);
} catch {
  console.error(`ERROR: BASELINE_TSV does not exist: ${baselinePath}`);
  process.exit(2);
}
if (!st.isFile()) {
  console.error(`ERROR: BASELINE_TSV is not a regular file: ${baselinePath}`);
  process.exit(2);
}

const realBaseline = fs.realpathSync(baselinePath);
const realOut = resolveReal(outDir);
const realSummary = path.join(realOut, 'summary.tsv');

if (realBaseline === realSummary) {
  console.error(`ERROR: BASELINE_TSV points to the output summary.tsv (${realSummary}); copy it elsewhere or set a different OUT_DIR.`);
  process.exit(2);
}
if (cleanFlag === '1' && (realBaseline === realOut || realBaseline.startsWith(realOut + path.sep))) {
  console.error(`ERROR: refusing to --clean OUT_DIR (${realOut}) because BASELINE_TSV (${realBaseline}) is inside it.`);
  process.exit(2);
}

const firstLine = fs.readFileSync(realBaseline, 'utf8').split(/\r?\n/, 1)[0] || '';
const hdr = firstLine.split('\t');
if (!hdr.includes('project') || !hdr.includes('skjs_ms')) {
  console.error(`ERROR: BASELINE_TSV is missing required columns ('project', 'skjs_ms'): ${baselinePath}`);
  process.exit(2);
}
NODE
}

# Compare current summary.tsv against a baseline summary.tsv.
# Exit codes: 0 = pass, 1 = perf regression or tool failure, 2 = invalid inputs / 0 compared.
compare_baseline_tsv() {
  local baseline_tsv="$1"
  local current_tsv="$2"
  local max_pct="$3"
  local min_ms="$4"

  node - "${baseline_tsv}" "${current_tsv}" "${max_pct}" "${min_ms}" <<'NODE'
const fs = require('fs');
const [,, baselinePath, currentPath, maxPctRaw, minMsRaw] = process.argv;

function parseNonNegFinite(name, raw) {
  if (raw === undefined || raw.trim() === '' || !Number.isFinite(Number(raw)) || Number(raw) < 0) {
    console.error(`ERROR: ${name} must be a non-negative number (got '${raw}')`);
    process.exit(2);
  }
  return Number(raw);
}

const maxPct = parseNonNegFinite('MAX_REGRESSION_PCT', maxPctRaw);
const minMs = parseNonNegFinite('MIN_REGRESSION_MS', minMsRaw);

function readTsv(p, label) {
  const text = fs.readFileSync(p, 'utf8').trimEnd();
  const lines = text ? text.split(/\r?\n/) : [];
  if (lines.length === 0) {
    console.error(`ERROR: ${label} is empty: ${p}`);
    process.exit(2);
  }
  const hdr = lines[0].split('\t');
  if (!hdr.includes('project') || !hdr.includes('skjs_ms')) {
    console.error(`ERROR: ${label} is missing required columns ('project', 'skjs_ms'): ${p}`);
    process.exit(2);
  }
  const map = new Map();
  for (let idx = 1; idx < lines.length; idx++) {
    const line = lines[idx];
    if (!line.trim()) continue;
    const cols = line.split('\t');
    const obj = {};
    for (let i = 0; i < hdr.length; i++) obj[hdr[i]] = cols[i];
    if (!obj.project) {
      console.error(`ERROR: ${label} line ${idx + 1} has empty project column: ${p}`);
      process.exit(2);
    }
    const skjsMs = Number(obj.skjs_ms);
    if (obj.skjs_ms === undefined || obj.skjs_ms === '' || !Number.isFinite(skjsMs) || skjsMs < 0) {
      console.error(`ERROR: ${label} line ${idx + 1} has invalid skjs_ms '${obj.skjs_ms}' for ${obj.project}: ${p}`);
      process.exit(2);
    }
    const errRaw = obj.skjs_error_count;
    const errCount = errRaw === undefined || errRaw === '' ? 0 : Number(errRaw);
    map.set(obj.project, {
      skjs_ms: skjsMs,
      skjs_profile: obj.skjs_profile || 'unknown',
      skjs_error_count: Number.isFinite(errCount) ? errCount : 0,
    });
  }
  return map;
}

const base = readTsv(baselinePath, 'BASELINE_TSV');
const cur = readTsv(currentPath, 'summary.tsv');
const regressions = [];
const toolFailures = [];
const profileWarnings = new Map();
let compared = 0;

for (const [proj, curRow] of cur.entries()) {
  const baseRow = base.get(proj);
  if (!baseRow) continue;
  if (curRow.skjs_error_count < 0) {
    toolFailures.push(proj);
    continue;
  }
  if (baseRow.skjs_error_count < 0) {
    console.warn(`WARN: skipping ${proj} (baseline had skjs tool failure)`);
    continue;
  }
  compared++;
  if (baseRow.skjs_profile === 'unknown') {
    const key = `unknown->${curRow.skjs_profile}`;
    profileWarnings.set(key, (profileWarnings.get(key) || 0) + 1);
  } else if (curRow.skjs_profile !== baseRow.skjs_profile) {
    const key = `${baseRow.skjs_profile}->${curRow.skjs_profile}`;
    profileWarnings.set(key, (profileWarnings.get(key) || 0) + 1);
  }
  const deltaMs = curRow.skjs_ms - baseRow.skjs_ms;
  const pct = baseRow.skjs_ms > 0
    ? (deltaMs * 100) / baseRow.skjs_ms
    : (deltaMs > 0 ? Infinity : 0);
  if (deltaMs >= minMs && pct > maxPct) {
    regressions.push({ proj, baseMs: baseRow.skjs_ms, curMs: curRow.skjs_ms, deltaMs, pct });
  }
}

for (const [pair, count] of profileWarnings.entries()) {
  const [bp, cp] = pair.split('->');
  if (bp === 'unknown') {
    console.warn(`WARN: ${count} project(s) compared against legacy baseline without skjs_profile (current=${cp})`);
  } else {
    console.warn(`WARN: ${count} project(s) have profile mismatch: baseline=${bp}, current=${cp}`);
  }
}

if (toolFailures.length > 0) {
  console.error(`PERF GATE FAILED: ${toolFailures.length} project(s) had skjs tool failures in current run (missing binary or crash): ${toolFailures.join(', ')}`);
  process.exit(1);
}

if (compared === 0) {
  console.error(`ERROR: no overlapping valid projects between ${currentPath} and BASELINE_TSV (${baselinePath})`);
  process.exit(2);
}

if (regressions.length > 0) {
  console.error(`PERF REGRESSION: ${regressions.length}/${compared} project(s) exceeded +${maxPct}% (and >= +${minMs}ms) vs ${baselinePath}:`);
  for (const r of regressions) {
    const pctStr = Number.isFinite(r.pct) ? `+${r.pct.toFixed(1)}%` : '+inf%';
    console.error(`  ${r.proj}: ${r.baseMs}ms -> ${r.curMs}ms (+${r.deltaMs}ms, ${pctStr})`);
  }
  process.exit(1);
}

console.log(`Perf baseline check passed (${compared} project(s) compared against ${baselinePath}; threshold +${maxPct}% / +${minMs}ms).`);
NODE
}

run_selftest() {
  local td fails=0
  td="$(mktemp -d)"
  # shellcheck disable=SC2064
  trap "rm -rf '${td}'" RETURN

  assert_eq() {
    local name="$1" expected="$2" actual="$3"
    if [[ "${actual}" == "${expected}" ]]; then
      echo "ok - ${name}"
    else
      echo "FAIL - ${name}: expected [${expected}] got [${actual}]"
      fails=$((fails + 1))
    fi
  }

  assert_rc() {
    local name="$1" expected_rc="$2"
    shift 2
    local out rc=0
    out="$("$@" 2>&1)" || rc=$?
    if [[ "${rc}" -eq "${expected_rc}" ]]; then
      echo "ok - ${name}"
    else
      echo "FAIL - ${name}: expected exit ${expected_rc}, got ${rc}"
      printf '%s\n' "${out}" | sed 's/^/  /'
      fails=$((fails + 1))
    fi
  }

  assert_rc_and_grep() {
    local name="$1" expected_rc="$2" pattern="$3"
    shift 3
    local out rc=0
    out="$("$@" 2>&1)" || rc=$?
    if [[ "${rc}" -eq "${expected_rc}" ]] && printf '%s\n' "${out}" | grep -qE -- "${pattern}"; then
      echo "ok - ${name}"
    else
      echo "FAIL - ${name}: expected exit ${expected_rc} matching /${pattern}/, got exit ${rc}"
      printf '%s\n' "${out}" | sed 's/^/  /'
      fails=$((fails + 1))
    fi
  }

  # 1. Profile detection (relative path, absolute path, custom path via --version --verbose)
  assert_eq "detect relative release path" "release" \
    "$(detect_skjs_profile "target/host/release/skjs" "custom")"
  assert_eq "detect relative dev path" "dev" \
    "$(detect_skjs_profile "target/host/dev/skjs" "custom")"
  assert_eq "detect absolute release path" "release" \
    "$(detect_skjs_profile "/work/skjs/target/host/release/skjs" "custom")"
  assert_eq "detect unknown non-executable fallback" "custom" \
    "$(detect_skjs_profile "${td}/missing-bin" "custom")"

  local fake_rel="${td}/skjs-copied"
  cat > "${fake_rel}" <<'SH'
#!/usr/bin/env bash
printf 'skjs 1.0.0 (abc)\nprofile: release\nhost: linux\n'
SH
  chmod +x "${fake_rel}"
  assert_eq "detect profile from --version --verbose on copied binary" "release" \
    "$(detect_skjs_profile "${fake_rel}" "custom")"

  local fake_dev="${td}/skjs-other"
  cat > "${fake_dev}" <<'SH'
#!/usr/bin/env bash
printf 'skjs 1.0.0 (abc)\nprofile: dev\nhost: linux\n'
SH
  chmod +x "${fake_dev}"
  assert_eq "detect dev profile from --version --verbose" "dev" \
    "$(detect_skjs_profile "${fake_dev}" "custom")"

  # 2. Upfront baseline & threshold validation
  mkdir -p "${td}/out"
  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/base.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t400\t0\n' >> "${td}/base.tsv"
  cp "${td}/base.tsv" "${td}/out/summary.tsv"
  cp "${td}/base.tsv" "${td}/out/other.tsv"
  printf 'col1\tcol2\nfoo\tbar\n' > "${td}/bad-hdr.tsv"

  assert_rc "validate valid baseline" 0 \
    validate_baseline_args "${td}/base.tsv" "${td}/out" 0 50 200
  assert_rc "validate rejects missing baseline" 2 \
    validate_baseline_args "${td}/nope.tsv" "${td}/out" 0 50 200
  assert_rc "validate rejects self-overwrite summary.tsv" 2 \
    validate_baseline_args "${td}/out/summary.tsv" "${td}/out" 0 50 200
  assert_rc "validate rejects --clean deleting BASELINE_TSV inside OUT_DIR" 2 \
    validate_baseline_args "${td}/out/other.tsv" "${td}/out" 1 50 200
  assert_rc "validate rejects non-numeric MAX_REGRESSION_PCT" 2 \
    validate_baseline_args "${td}/base.tsv" "${td}/out" 0 "50%" 200
  assert_rc "validate rejects negative MIN_REGRESSION_MS" 2 \
    validate_baseline_args "${td}/base.tsv" "${td}/out" 0 50 -10
  assert_rc "validate rejects missing required columns" 2 \
    validate_baseline_args "${td}/bad-hdr.tsv" "${td}/out" 0 50 200

  # 3. Baseline comparison cases
  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-ok.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t550\t0\n' >> "${td}/cur-ok.tsv"
  assert_rc "compare passes within threshold (+37.5%, +150ms)" 0 \
    compare_baseline_tsv "${td}/base.tsv" "${td}/cur-ok.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-small-ms.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t590\t0\n' >> "${td}/cur-small-ms.tsv"
  assert_rc "compare passes when delta < MIN_REGRESSION_MS" 0 \
    compare_baseline_tsv "${td}/base.tsv" "${td}/cur-small-ms.tsv" 10 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-reg.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t700\t0\n' >> "${td}/cur-reg.tsv"
  assert_rc_and_grep "compare fails on regression (+75%, +300ms)" 1 "PERF REGRESSION" \
    compare_baseline_tsv "${td}/base.tsv" "${td}/cur-reg.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-crash.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t0\t-1\n' >> "${td}/cur-crash.tsv"
  assert_rc_and_grep "compare fails on skjs tool failure (error_count=-1, ms=0)" 1 "PERF GATE FAILED" \
    compare_baseline_tsv "${td}/base.tsv" "${td}/cur-crash.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/base-zero.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t0\t0\n' >> "${td}/base-zero.tsv"
  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-from-zero.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t300\t0\n' >> "${td}/cur-from-zero.tsv"
  assert_rc_and_grep "compare catches 0ms -> 300ms regression (+inf%)" 1 '\+inf%' \
    compare_baseline_tsv "${td}/base-zero.tsv" "${td}/cur-from-zero.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-disjoint.tsv"
  printf 'generated-examples/other\t1000\t0\trelease\t400\t0\n' >> "${td}/cur-disjoint.tsv"
  assert_rc "compare fails when 0 projects overlap" 2 \
    compare_baseline_tsv "${td}/base.tsv" "${td}/cur-disjoint.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_ms\tskjs_error_count\n' > "${td}/base-legacy.tsv"
  printf 'generated-examples/a\t1000\t0\t400\t0\n' >> "${td}/base-legacy.tsv"
  assert_rc_and_grep "compare warns on legacy 5-column baseline" 0 "WARN:.*legacy baseline" \
    compare_baseline_tsv "${td}/base-legacy.tsv" "${td}/cur-ok.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-dev.tsv"
  printf 'generated-examples/a\t1000\t0\tdev\t450\t0\n' >> "${td}/cur-dev.tsv"
  assert_rc_and_grep "compare warns on profile mismatch" 0 "WARN:.*profile mismatch: baseline=release, current=dev" \
    compare_baseline_tsv "${td}/base.tsv" "${td}/cur-dev.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-bad-ms.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\tNaN\t0\n' >> "${td}/cur-bad-ms.tsv"
  assert_rc "compare rejects corrupted non-numeric skjs_ms" 2 \
    compare_baseline_tsv "${td}/base.tsv" "${td}/cur-bad-ms.tsv" 50 200

  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/base-fail.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t0\t-1\n' >> "${td}/base-fail.tsv"
  printf 'generated-examples/b\t1000\t0\trelease\t400\t0\n' >> "${td}/base-fail.tsv"
  printf 'project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count\n' > "${td}/cur-two.tsv"
  printf 'generated-examples/a\t1000\t0\trelease\t400\t0\n' >> "${td}/cur-two.tsv"
  printf 'generated-examples/b\t1000\t0\trelease\t450\t0\n' >> "${td}/cur-two.tsv"
  assert_rc_and_grep "compare skips baseline tool failure and compares remaining" 0 "WARN: skipping generated-examples/a" \
    compare_baseline_tsv "${td}/base-fail.tsv" "${td}/cur-two.tsv" 50 200

  if [[ "${fails}" -eq 0 ]]; then
    echo "selftest: all passed"
    return 0
  fi
  echo "selftest: ${fails} failure(s)"
  return 1
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  usage
  exit 0
fi

if [[ "${1:-}" == "--selftest" ]]; then
  run_selftest
  exit $?
fi

CLEAN="${CLEAN:-0}"
if [[ "${1:-}" == "--clean" ]]; then
  CLEAN=1
  shift
fi

TS_VERSION="${TS_VERSION:-5.7.3}"
OUT_DIR="${OUT_DIR:-.generated-examples-check}"
PROJECT_ROOT="${PROJECT_ROOT:-$(pwd)}"
BASELINE_TSV="${BASELINE_TSV:-}"
MAX_REGRESSION_PCT="${MAX_REGRESSION_PCT:-50}"
MIN_REGRESSION_MS="${MIN_REGRESSION_MS:-200}"

# Default to the release binary (what users run), not dev (issue #1034).
# SKJS_BIN overrides everything; otherwise SKJS_PROFILE selects release|dev.
SKJS_PROFILE="${SKJS_PROFILE:-release}"
skjs_bin_explicit=0
if [[ -n "${SKJS_BIN:-}" ]]; then
  skjs_bin_explicit=1
  SKJS_PROFILE="$(detect_skjs_profile "${SKJS_BIN}" "custom")"
else
  case "${SKJS_PROFILE}" in
    release) SKJS_BIN="${PROJECT_ROOT}/target/host/release/skjs" ;;
    dev)     SKJS_BIN="${PROJECT_ROOT}/target/host/dev/skjs" ;;
    *)
      echo "ERROR: SKJS_PROFILE must be 'release' or 'dev' (got '${SKJS_PROFILE}')"
      exit 2
      ;;
  esac
fi

IMPORT_STUBS_DIR="${PROJECT_ROOT}/import-stubs"
GENERATED_DIR="${PROJECT_ROOT}/generated-examples"

if [[ ! -d "${GENERATED_DIR}" ]]; then
  echo "ERROR: ${GENERATED_DIR} does not exist"
  exit 2
fi

if [[ ! -d "${IMPORT_STUBS_DIR}" ]]; then
  echo "ERROR: ${IMPORT_STUBS_DIR} does not exist"
  exit 2
fi

# Validate thresholds and BASELINE_TSV before --clean or running benchmarks.
validate_baseline_args "${BASELINE_TSV}" "${OUT_DIR}" "${CLEAN}" "${MAX_REGRESSION_PCT}" "${MIN_REGRESSION_MS}" || exit $?

summary_tsv="${OUT_DIR}/summary.tsv"
summary_json="${OUT_DIR}/summary.json"
if [[ "${CLEAN}" == "1" ]]; then
  # Safety: only allow cleaning paths inside PROJECT_ROOT, and refuse root-ish values.
  resolved_out="$(node -e "const p=require('path'); console.log(p.resolve(process.argv[1]));" "${OUT_DIR}")"
  resolved_root="$(node -e "const p=require('path'); console.log(p.resolve(process.argv[1]));" "${PROJECT_ROOT}")"
  if [[ -z "${resolved_out}" || "${resolved_out}" == "/" || "${resolved_out}" == "${resolved_root}" ]]; then
    echo "ERROR: refusing to --clean unsafe OUT_DIR=${OUT_DIR}"
    exit 2
  fi
  case "${resolved_out}" in
    "${resolved_root}"/*) ;;
    *)
      echo "ERROR: refusing to --clean OUT_DIR outside PROJECT_ROOT"
      echo "  OUT_DIR=${OUT_DIR}"
      echo "  PROJECT_ROOT=${PROJECT_ROOT}"
      exit 2
      ;;
  esac
  rm -rf "${resolved_out}"
fi
mkdir -p "${OUT_DIR}"
echo -e "project\ttsc_ms\ttsc_error_count\tskjs_profile\tskjs_ms\tskjs_error_count" > "${summary_tsv}"

tsc_version_file="${OUT_DIR}/tsc-version.txt"
mkdir -p "${OUT_DIR}"

if command -v npx >/dev/null 2>&1; then
  # Suppress npm update notifier noise for reproducible outputs.
  tsc_ver="$(
    NPM_CONFIG_UPDATE_NOTIFIER=false \
      npx -y -p "typescript@${TS_VERSION}" tsc --version 2>/dev/null | head -n 1
  )"
  if [[ -n "${tsc_ver}" ]]; then
    mkdir -p "${OUT_DIR}"
    echo "${tsc_ver}" > "${tsc_version_file}"
  else
    mkdir -p "${OUT_DIR}"
    echo "UNKNOWN" > "${tsc_version_file}"
  fi
  echo "tsc version:"
  cat "${tsc_version_file}"
else
  mkdir -p "${OUT_DIR}"
  echo "npx not found" > "${tsc_version_file}"
  echo "tsc version:"
  cat "${tsc_version_file}"
fi

if [[ ! -x "${SKJS_BIN}" && "${skjs_bin_explicit}" -eq 0 ]]; then
  # Common case inside the Docker image: build outputs are not present yet.
  if command -v skargo >/dev/null 2>&1; then
    if [[ "${SKJS_PROFILE}" == "release" ]]; then
      echo "SKJS release binary missing; attempting build with skargo build --release --bin skjs..."
      (cd "${PROJECT_ROOT}" && skargo build --release --bin skjs) || true
    elif [[ "${SKJS_PROFILE}" == "dev" ]]; then
      echo "SKJS dev binary missing; attempting build with skargo build --bin skjs..."
      (cd "${PROJECT_ROOT}" && skargo build --bin skjs) || true
    fi
  fi
fi
SKJS_PROFILE="$(detect_skjs_profile "${SKJS_BIN}" "${SKJS_PROFILE}")"
echo "skjs binary: ${SKJS_BIN} (profile: ${SKJS_PROFILE})"

tmpdir="$(mktemp -d)"
cleanup() { rm -rf "${tmpdir}"; }
trap cleanup EXIT

now_ms() {
  # Prefer node for portability; date formatting differs across distros.
  node -e "process.stdout.write(String(Date.now()))"
}

ONLY_PROJECT="${ONLY_PROJECT:-}"

# Map known stub modules explicitly (Node16 module resolution requires the file).
# The overlay is written into a temp dir, so `include`/`exclude` (which tsc
# resolves against the config file's own directory) must be made absolute
# against the project dir, or tsc finds zero inputs (TS18003).
mk_tsc_overlay() {
  project_dir="$1"
  project_tsconfig="${project_dir}/tsconfig.json"
  overlay="${tmpdir}/tsconfig-overlay-$(echo "${project_dir}" | tr '/:' '__').json"

  node - "${project_tsconfig}" "${project_dir}" "${PROJECT_ROOT}" "${overlay}" <<'NODE'
const fs = require('fs');
const path = require('path');
const [,, projectTsconfig, projectDir, projectRoot, outFile] = process.argv;
const base = JSON.parse(fs.readFileSync(projectTsconfig, 'utf8'));

// include/exclude in a config resolve against that config's directory; the
// overlay lives in a temp dir, so anchor them at the project directory.
const abs = (p) => (path.isAbsolute(p) ? p : path.join(projectDir, p));
const include = (Array.isArray(base.include) && base.include.length ? base.include : ['**/*']).map(abs);
const exclude = (Array.isArray(base.exclude) && base.exclude.length
  ? base.exclude
  : ['node_modules', 'bower_components', 'jspm_packages', 'dist']
).map(abs).concat([path.join(projectDir, '**/node_modules'), path.join(projectDir, 'dist')]);

const overlay = {
  extends: projectTsconfig,
  compilerOptions: {
    noEmit: true,
    // Project configs ask for bun-types, which is not installed in this repo.
    types: [],
    baseUrl: projectRoot,
    paths: {
      '@skipruntime/core': ['import-stubs/@skipruntime/core/index.d.ts'],
      // Subpath imports like '@skipruntime/core/json.js' resolve to the
      // matching directory's index.d.ts (import-stubs/@skipruntime/core/json.js/index.d.ts).
      '@skipruntime/core/*': ['import-stubs/@skipruntime/core/*/index.d.ts'],
      '@skipruntime/helpers': ['import-stubs/@skipruntime/helpers/index.d.ts'],
      '@skipruntime/server': ['import-stubs/@skipruntime/server/index.d.ts'],
      '@skip-adapter/fastify': ['import-stubs/@skip-adapter/fastify/index.d.ts'],
      '@fastify/*': ['import-stubs/@fastify/*/index.d.ts'],
      fastify: ['import-stubs/fastify/index.d.ts'],
      pino: ['import-stubs/pino/index.d.ts']
    }
  },
  include,
  exclude
};
fs.writeFileSync(outFile, JSON.stringify(overlay, null, 2) + '\n');
NODE
  echo "${overlay}"
}

list_projects() {
  # Print project directories containing a tsconfig.json, sorted.
  # Use LC_ALL=C for stable ordering.
  if [[ -n "${ONLY_PROJECT}" ]]; then
    echo "${ONLY_PROJECT}"
    return 0
  fi
  (cd "${PROJECT_ROOT}" && find "generated-examples" -name tsconfig.json -print) | \
    sed 's#/tsconfig.json$##' | LC_ALL=C sort -u
}

run_tsc() {
  project_rel="$1"
  out_dir="${OUT_DIR}/${project_rel}"
  mkdir -p "${out_dir}"

  overlay="$(mk_tsc_overlay "${PROJECT_ROOT}/${project_rel}")"
  out_file="${out_dir}/tsc.txt"
  counts_file="${out_dir}/tsc.errors.json"

  if ! command -v npx >/dev/null 2>&1; then
    echo "npx not found" > "${out_file}"
    echo "{}" > "${counts_file}"
    echo "RESULT" 0 -1
    return 0
  fi

  start_ms="$(now_ms)"
  NPM_CONFIG_UPDATE_NOTIFIER=false \
    npx -y -p "typescript@${TS_VERSION}" tsc --noEmit -p "${overlay}" > "${out_file}" 2>&1
  ec=$?
  end_ms="$(now_ms)"
  dur_ms="$((end_ms - start_ms))"

  # Count errors by TS code + message (stable across file/line changes),
  # and keep a few sample locations for each signature.
  node - <<'NODE' "${out_file}" "${counts_file}"
const fs = require('fs');
const [,, inFile, countsOutFile] = process.argv;
const text = fs.existsSync(inFile) ? fs.readFileSync(inFile, 'utf8') : '';
const lines = text.split(/\r?\n/);
const counts = Object.create(null);

// Example:
// path/to/file.ts(12,34): error TS1234: Message
const re = /^(.*)\((\d+),(\d+)\):\s*error\s+TS(\d+):\s*(.*)$/;
const signatureSamples = Object.create(null);

function takeSample(arr, sample, limit) {
  if (arr.length < limit) arr.push(sample);
}

for (const ln of lines) {
  const m = ln.match(re);
  if (!m) continue;
  const file = m[1];
  const line = Number(m[2]);
  const col = Number(m[3]);
  const code = m[4];
  const msg = m[5];
  const signature = `TS${code}: ${msg}`;

  counts[signature] = (counts[signature] || 0) + 1;
  if (!signatureSamples[signature]) signatureSamples[signature] = [];
  takeSample(signatureSamples[signature], { file, line, col }, 5);
}

// Derive block counts + keep signature-level samples
const total = Object.values(counts).reduce((a, b) => a + b, 0);
fs.writeFileSync(countsOutFile, JSON.stringify({ total, counts, signatureSamples }, null, 2));
NODE

  err_total="$(
    node -e "const fs=require('fs'); const p=process.argv[1]; const j=JSON.parse(fs.readFileSync(p,'utf8')); process.stdout.write(String(j.total||0));" \
      "${counts_file}" 2>/dev/null
  )"
  if [[ -z "${err_total}" ]]; then err_total=0; fi

  if [[ $ec -eq 0 ]]; then
    echo "ok ${project_rel} (tsc)"
    echo "RESULT" "${dur_ms}" "${err_total}"
  else
    echo "fail ${project_rel} (tsc) exit=${ec}"
    # Print a short preview to stdout for interactive use
    head -n 20 "${out_file}" | sed 's/^/  /'
    # If tsc failed but produced 0 parsed errors, treat as a tool failure.
    if [[ "${err_total}" == "0" ]]; then err_total=-1; fi
    echo "RESULT" "${dur_ms}" "${err_total}"
  fi
}

run_skjs() {
  project_rel="$1"
  out_dir="${OUT_DIR}/${project_rel}"
  mkdir -p "${out_dir}"

  out_file="${out_dir}/skjs.txt"
  counts_file="${out_dir}/skjs.errors.json"

  if [[ ! -x "${SKJS_BIN}" ]]; then
    echo "SKJS binary missing or not executable: ${SKJS_BIN}" > "${out_file}"
    echo "{}" > "${counts_file}"
    echo "RESULT" 0 -1
    return 0
  fi

  start_ms="$(now_ms)"
  "${SKJS_BIN}" check --import-stubs "${IMPORT_STUBS_DIR}" "${PROJECT_ROOT}/${project_rel}" > "${out_file}" 2>&1
  ec=$?
  end_ms="$(now_ms)"
  dur_ms="$((end_ms - start_ms))"

  # Parse SKJS error blocks separated by blank lines.
  # For each block, compute a signature and keep a few sample locations.
  node - <<'NODE' "${out_file}" "${counts_file}"
const fs = require('fs');
const [,, inFile, countsOutFile] = process.argv;
const text = fs.existsSync(inFile) ? fs.readFileSync(inFile, 'utf8') : '';
const lines = text.split(/\r?\n/);

function normalizeTypeyMessage(msg) {
  // Normalize common type-bearing messages so variants cluster.
  // Examples:
  // - "This is of type: MetricData" -> "This is of type: <TYPE>"
  // - "It is incompatible with: string" -> "It is incompatible with: <TYPE>"
  // - "It does not implement: Json" -> keep
  return msg
    .replace(/This is of type:\s*.+$/, 'This is of type: <TYPE>')
    .replace(/It is incompatible with:\s*.+$/, 'It is incompatible with: <TYPE>')
    .replace(/Please add a type annotation.*$/, 'Please add a type annotation')
    .replace(/Missing type annotation.*$/, 'Missing type annotation');
}

// Parse (File line, message) pairs.
const fileRe = /^File \"([^\"]+)\", line (\d+), character (\d+-\d+):$/;
const dockerPrefix = '/work/skjs/';

const blocks = [];
let cur = [];
for (const ln of lines) {
  if (ln.trim() === '') {
    if (cur.length > 0) {
      blocks.push(cur);
      cur = [];
    }
  } else {
    cur.push(ln);
  }
}
if (cur.length > 0) blocks.push(cur);

function takeSample(arr, sample, limit) {
  if (arr.length < limit) arr.push(sample);
}

const counts = Object.create(null);
const signatureSamples = Object.create(null);

for (const bLines of blocks) {
  // Extract pairs
  const pairs = [];
  for (let i = 0; i < bLines.length - 1; i++) {
    const m = bLines[i].match(fileRe);
    if (!m) continue;
    let file = m[1];
    if (file.startsWith(dockerPrefix)) file = file.slice(dockerPrefix.length);
    const line = Number(m[2]);
    const chr = m[3];
    const msg = (bLines[i + 1] || '').trim();
    if (!msg) continue;
    pairs.push({ file, line, chr, msg });
  }
  if (pairs.length === 0) continue;

  // Prefer a sample location in generated-examples over import-stubs.
  let samplePair = pairs[0];
  for (const p of pairs) {
    if (p.file.startsWith('generated-examples/')) {
      samplePair = p;
      break;
    }
  }

  const primary = pairs[0].msg;
  const normPrimary = normalizeTypeyMessage(primary);

  // Add a small amount of normalized context for better clustering, but avoid overfitting.
  // Keep up to 2 distinct "secondary" messages from within the block.
  const secondary = [];
  for (let i = 1; i < pairs.length; i++) {
    const nm = normalizeTypeyMessage(pairs[i].msg);
    if (nm === normPrimary) continue;
    if (secondary.includes(nm)) continue;
    secondary.push(nm);
    if (secondary.length >= 2) break;
  }

  const signature = secondary.length > 0 ? `${normPrimary} :: ${secondary.join(' | ')}` : normPrimary;

  counts[signature] = (counts[signature] || 0) + 1;
  if (!signatureSamples[signature]) signatureSamples[signature] = [];
  takeSample(signatureSamples[signature], { file: samplePair.file, line: samplePair.line, chr: samplePair.chr }, 5);

}

const total = Object.values(counts).reduce((a, b) => a + b, 0);
fs.writeFileSync(countsOutFile, JSON.stringify({ total, counts, signatureSamples }, null, 2));
NODE

  err_total="$(
    node -e "const fs=require('fs'); const p=process.argv[1]; const j=JSON.parse(fs.readFileSync(p,'utf8')); process.stdout.write(String(j.total||0));" \
      "${counts_file}" 2>/dev/null
  )"
  if [[ -z "${err_total}" ]]; then err_total=0; fi

  if [[ $ec -eq 0 ]]; then
    echo "ok ${project_rel} (skjs)"
    echo "RESULT" "${dur_ms}" "${err_total}"
  else
    echo "fail ${project_rel} (skjs) exit=${ec}"
    head -n 20 "${out_file}" | sed 's/^/  /'
    # If skjs failed but produced 0 parsed errors, treat as a tool failure.
    if [[ "${err_total}" == "0" ]]; then err_total=-1; fi
    echo "RESULT" "${dur_ms}" "${err_total}"
  fi
}

projects="$(list_projects)"
if [[ -z "${projects}" ]]; then
  echo "No projects found under generated-examples/"
  exit 0
fi

while IFS= read -r project_rel; do
  # Each project must have a tsconfig.json
  if [[ ! -f "${PROJECT_ROOT}/${project_rel}/tsconfig.json" ]]; then
    continue
  fi

  tsc_res="$(run_tsc "${project_rel}")"
  tsc_ms="$(echo "${tsc_res}" | tail -n 1 | awk '{print $2}')"
  tsc_errs="$(echo "${tsc_res}" | tail -n 1 | awk '{print $3}')"

  skjs_res="$(run_skjs "${project_rel}")"
  skjs_ms="$(echo "${skjs_res}" | tail -n 1 | awk '{print $2}')"
  skjs_errs="$(echo "${skjs_res}" | tail -n 1 | awk '{print $3}')"

  echo -e "${project_rel}\t${tsc_ms}\t${tsc_errs}\t${SKJS_PROFILE}\t${skjs_ms}\t${skjs_errs}" >> "${summary_tsv}"
done <<< "${projects}"

# Produce a JSON summary (requires node, which is available in skiplabs/skip image).
SKJS_BIN="${SKJS_BIN}" SKJS_PROFILE="${SKJS_PROFILE}" OUT_DIR="${OUT_DIR}" node - <<'NODE'
const fs = require('fs');
const path = require('path');

const outDir = process.env.OUT_DIR || '.generated-examples-check';
const skjsBin = process.env.SKJS_BIN || './target/host/release/skjs';
const skjsProfile = process.env.SKJS_PROFILE || 'release';
const summaryTsv = path.join(outDir, 'summary.tsv');
const tsv = fs.readFileSync(summaryTsv, 'utf8').trimEnd().split('\n');
const header = tsv[0].split('\t');
const rows = tsv.slice(1).filter(Boolean).map(line => {
  const cols = line.split('\t');
  const row = {};
  for (let i = 0; i < header.length; i++) row[header[i]] = cols[i];
  row.tsc_ms = Number(row.tsc_ms);
  row.tsc_error_count = Number(row.tsc_error_count);
  row.skjs_ms = Number(row.skjs_ms);
  row.skjs_error_count = Number(row.skjs_error_count);
  return row;
});

function runCmd(cmd) {
  try {
    const { execSync } = require('child_process');
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8').trim();
  } catch {
    return null;
  }
}

const counts = {
  projects: rows.length,
  tsc_ok: rows.filter(r => r.tsc_error_count === 0).length,
  tsc_fail: rows.filter(r => r.tsc_error_count !== 0).length,
  skjs_ok: rows.filter(r => r.skjs_error_count === 0).length,
  skjs_fail: rows.filter(r => r.skjs_error_count !== 0).length,
  tsc_total_ms: rows.reduce((a, r) => a + (r.tsc_ms || 0), 0),
  skjs_total_ms: rows.reduce((a, r) => a + (r.skjs_ms || 0), 0),
  tsc_total_errors: rows.reduce((a, r) => a + (r.tsc_error_count > 0 ? r.tsc_error_count : 0), 0),
  skjs_total_errors: rows.reduce((a, r) => a + (r.skjs_error_count > 0 ? r.skjs_error_count : 0), 0),
  tsc_tool_failures: rows.filter(r => r.tsc_error_count < 0).length,
  skjs_tool_failures: rows.filter(r => r.skjs_error_count < 0).length,
};

function readJsonIfExists(p) {
  try {
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function mergeCounts(into, countsObj) {
  if (!countsObj) return;
  for (const [k, v] of Object.entries(countsObj)) {
    into[k] = (into[k] || 0) + Number(v || 0);
  }
}

function mergeProjectSets(into, sigToProjects, project, countsObj) {
  if (!countsObj) return;
  for (const k of Object.keys(countsObj)) {
    if (!sigToProjects[k]) sigToProjects[k] = new Set();
    sigToProjects[k].add(project);
    into[k] = (into[k] || 0) + Number(countsObj[k] || 0);
  }
}

function mergeSamples(into, samplesObj) {
  if (!samplesObj) return;
  for (const [sig, samples] of Object.entries(samplesObj)) {
    if (!into[sig]) into[sig] = [];
    for (const s of samples) {
      if (into[sig].length >= 5) break;
      // dedupe by file:line
      const key = `${s.file}:${s.line}:${s.chr || s.col || ''}`;
      if (into[sig].some(x => `${x.file}:${x.line}:${x.chr || x.col || ''}` === key)) continue;
      into[sig].push(s);
    }
  }
}

// Aggregate error cardinalities across all projects.
const tsc_counts_all = {};
const skjs_counts_all = {};
const tsc_projects_by_sig = Object.create(null);
const skjs_projects_by_sig = Object.create(null);
const tsc_samples_by_sig = Object.create(null);
const skjs_samples_by_sig = Object.create(null);
for (const r of rows) {
  const projDir = path.join(outDir, r.project);
  const tscErr = readJsonIfExists(path.join(projDir, 'tsc.errors.json'));
  const skjsErr = readJsonIfExists(path.join(projDir, 'skjs.errors.json'));
  mergeProjectSets(tsc_counts_all, tsc_projects_by_sig, r.project, tscErr && tscErr.counts);
  mergeProjectSets(skjs_counts_all, skjs_projects_by_sig, r.project, skjsErr && skjsErr.counts);
  mergeSamples(tsc_samples_by_sig, tscErr && tscErr.signatureSamples);
  mergeSamples(skjs_samples_by_sig, skjsErr && skjsErr.signatureSamples);
}

function topN(countsObj, n) {
  return Object.entries(countsObj)
    .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([signature, count]) => ({ signature, count }));
}

function enrich(top, projectsBySig, samplesBySig) {
  return top.map(({ signature, count }) => ({
    signature,
    count,
    projects_affected: projectsBySig[signature] ? projectsBySig[signature].size : 0,
    samples: (samplesBySig[signature] || []).slice().sort((a, b) => {
      const aGen = (a.file || '').startsWith('generated-examples/') ? 0 : 1;
      const bGen = (b.file || '').startsWith('generated-examples/') ? 0 : 1;
      if (aGen !== bGen) return aGen - bGen;
      return `${a.file}:${a.line}`.localeCompare(`${b.file}:${b.line}`);
    }),
  }));
}

function runExec(cmd, args) {
  try {
    const { execFileSync } = require('child_process');
    return execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8').trim();
  } catch {
    return null;
  }
}

const summary = {
  generated_at: new Date().toISOString(),
  ts_version: fs.existsSync(path.join(outDir, 'tsc-version.txt'))
    ? fs.readFileSync(path.join(outDir, 'tsc-version.txt'), 'utf8').split('\n')[0].trim()
    : null,
  metadata: {
    node: process.version,
    npm: runCmd('npm --version'),
    git_skjs_sha: runCmd('git -C . rev-parse HEAD'),
    git_skip_sha: runCmd('git -C ../skip rev-parse HEAD'),
    skjs_bin: skjsBin,
    skjs_profile: skjsProfile,
    skjs_version: runExec(skjsBin, ['--version']),
  },
  counts,
  error_cardinality: {
    tsc_top: enrich(topN(tsc_counts_all, 50), tsc_projects_by_sig, tsc_samples_by_sig),
    skjs_top: enrich(topN(skjs_counts_all, 50), skjs_projects_by_sig, skjs_samples_by_sig),
  },
  rows,
};

fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2));
NODE

echo "Wrote:"
echo "  - ${summary_tsv}"
echo "  - ${summary_json}"
echo "  - ${OUT_DIR}/<project>/tsc.txt"
echo "  - ${OUT_DIR}/<project>/skjs.txt"

if [[ -n "${BASELINE_TSV}" ]]; then
  compare_baseline_tsv "${BASELINE_TSV}" "${summary_tsv}" "${MAX_REGRESSION_PCT}" "${MIN_REGRESSION_MS}" || exit $?
fi


