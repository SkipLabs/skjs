#!/usr/bin/env bash
#
# test_generate_pipeline.sh — validate .buildkite/pipeline.yml and every mode
# of .buildkite/generate_pipeline.sh (run by `make check-sh`).

set -euo pipefail

script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
repo_root=$(cd "$script_dir/.." && pwd)
cd "$repo_root"

failures=0

has_pyyaml=false
if python3 -c 'import yaml' 2>/dev/null; then
  has_pyyaml=true
elif [ -n "${CI:-}${CIRCLECI:-}${BUILDKITE:-}" ]; then
  echo "FAIL PyYAML is required when running test_generate_pipeline.sh in CI" >&2
  exit 1
fi

check_case() {
  local desc="$1" want="$2"
  shift 2
  local yaml_out got
  if ! yaml_out=$(env "$@" .buildkite/generate_pipeline.sh); then
    echo "FAIL $desc (generator failed)"
    failures=$((failures + 1))
    return
  fi
  if $has_pyyaml; then
    got=$(python3 -c '
import sys, yaml
doc = yaml.safe_load(sys.stdin)
assert isinstance(doc, dict) and isinstance(doc.get("steps"), list), "missing steps list"
keys = [s["key"] for s in doc["steps"] if s.get("key") and s["key"] != "all-checks"]
print(" ".join(sorted(keys)))
' <<< "$yaml_out")
  else
    got=$(awk '/^    key: / && $2 != "all-checks" { print $2 }' <<< "$yaml_out" \
      | sort | tr '\n' ' ' | sed 's/ $//')
  fi
  if [ "$got" = "$want" ]; then
    echo "ok   $desc"
  else
    echo "FAIL $desc: expected [$want] got [$got]"
    failures=$((failures + 1))
  fi
}

if $has_pyyaml; then
  python3 -c 'import yaml; yaml.safe_load(open(".buildkite/pipeline.yml"))'
  echo "ok   .buildkite/pipeline.yml valid YAML"
fi

check_case "PR docs-only" "" \
  BUILDKITE_BRANCH=feature BUILDKITE_TAG="" BUILDKITE_SOURCE=webhook _PIPELINE_RUNTYPE="" SKJS_CI_CLASS_OVERRIDE=docs-only
check_case "PR infra-only" "fast-checks" \
  BUILDKITE_BRANCH=feature BUILDKITE_TAG="" BUILDKITE_SOURCE=webhook _PIPELINE_RUNTYPE="" SKJS_CI_CLASS_OVERRIDE=infra-only
check_case "PR full" "build-amd64" \
  BUILDKITE_BRANCH=feature BUILDKITE_TAG="" BUILDKITE_SOURCE=webhook _PIPELINE_RUNTYPE="" SKJS_CI_CLASS_OVERRIDE=full
check_case "main push runs amd64 + arm64 + sync" "build-amd64 sync-to-upstream test-arm64" \
  BUILDKITE_BRANCH=main BUILDKITE_PULL_REQUEST=false BUILDKITE_TAG="" BUILDKITE_SOURCE=webhook _PIPELINE_RUNTYPE="" SKJS_CI_CLASS_OVERRIDE=full
check_case "fork PR from branch main skips sync and arm64" "build-amd64" \
  BUILDKITE_BRANCH=main BUILDKITE_PULL_REQUEST=123 BUILDKITE_TAG="" BUILDKITE_SOURCE=webhook _PIPELINE_RUNTYPE="" SKJS_CI_CLASS_OVERRIDE=full
check_case "release tag runs amd64 + arm64 without sync" "build-amd64 test-arm64" \
  BUILDKITE_BRANCH="" BUILDKITE_TAG="v0.5.0" BUILDKITE_SOURCE=webhook _PIPELINE_RUNTYPE="" SKJS_CI_CLASS_OVERRIDE=full
check_case "scheduled sync emits sync-from-upstream" "sync-from-upstream" \
  BUILDKITE_BRANCH=main BUILDKITE_TAG="" BUILDKITE_SOURCE=schedule _PIPELINE_RUNTYPE=sync SKJS_CI_CLASS_OVERRIDE=""

# Verify sync-to-upstream depends on both build-amd64 and test-arm64 on main,
# and special characters in env vars produce valid quoted YAML.
if $has_pyyaml; then
  main_yaml=$(BUILDKITE_BRANCH=main BUILDKITE_PULL_REQUEST=false BUILDKITE_TAG="" \
    BUILDKITE_SOURCE=webhook _PIPELINE_RUNTYPE="" SKJS_CI_CLASS_OVERRIDE=full \
    BUILDKITE_QUEUE_K8S='q:with:colons' SKIP_REPO_URL='https://example.com/skip?a=1&b="2"' \
    .buildkite/generate_pipeline.sh)
  python3 -c '
import sys, yaml
doc = yaml.safe_load(sys.stdin)
by_key = {s["key"]: s for s in doc["steps"]}
deps = by_key["sync-to-upstream"]["depends_on"]
assert "build-amd64" in deps and "test-arm64" in deps, deps
assert by_key["build-amd64"]["agents"]["queue"] == "q:with:colons"
assert by_key["build-amd64"]["env"]["SKIP_REPO_URL"] == "https://example.com/skip?a=1&b=\"2\""
' <<< "$main_yaml"
  echo "ok   main push sync-to-upstream depends_on and YAML quoting"
fi

if [ "$failures" -ne 0 ]; then
  echo "test_generate_pipeline.sh: $failures failure(s)" >&2
  exit 1
fi
