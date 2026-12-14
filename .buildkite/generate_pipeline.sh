#!/usr/bin/env bash
#
# generate_pipeline.sh — render the dynamic Buildkite pipeline for skjs using
# the shared bin/ci_classify_changes.sh classifier and bin/ci_clone_skip.sh.
#
# Optional environment variables (injected by the pipeline bootstrap):
#   CI_IMAGE_PREFIX          Registry mirror prefix (empty defaults to Docker Hub)
#   CI_IMAGE_TAG             Tag for skiplabs/skip (default: latest)
#   SKIP_REPO_URL            Companion skip repo URL (default: https://github.com/SkipLabs/skip)
#   BUILDKITE_QUEUE_K8S      Queue for Linux container jobs (default: default)
#   BUILDKITE_QUEUE_ARM64    Queue for ARM64 jobs (default: BUILDKITE_QUEUE_K8S)
#   BUILDKITE_RC_{TINY,SETUP,SMALL,LARGE,ARM64}
#                            Optional agent resource_class tags
#   BUILDKITE_BRANCH         Current branch (defaults to current git branch)
#   BUILDKITE_TAG            Tag being built, if any
#   _PIPELINE_RUNTYPE        Reserved for special run types (must be empty)
#   SKJS_CI_CLASS_OVERRIDE   Override change class for testing (docs-only|infra-only|full)

set -euo pipefail

IMG_TAG="${CI_IMAGE_TAG:-latest}"
if [ -n "${CI_IMAGE_PREFIX:-}" ]; then
  IMG_SKIP="${CI_IMAGE_PREFIX%/}/skiplabs/skip:${IMG_TAG}"
else
  IMG_SKIP="skiplabs/skip:${IMG_TAG}"
fi
SKIP_URL="${SKIP_REPO_URL:-https://github.com/SkipLabs/skip}"

QUEUE_K8S="${BUILDKITE_QUEUE_K8S:-default}"
QUEUE_ARM64="${BUILDKITE_QUEUE_ARM64:-$QUEUE_K8S}"
RC_TINY="${BUILDKITE_RC_TINY:-}"
RC_SMALL="${BUILDKITE_RC_SMALL:-}"
RC_LARGE="${BUILDKITE_RC_LARGE:-}"
RC_ARM64="${BUILDKITE_RC_ARM64:-}"

BRANCH="${BUILDKITE_BRANCH:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "")}"
TAG="${BUILDKITE_TAG:-}"
RUNTYPE="${_PIPELINE_RUNTYPE:-}"
IS_PR=false
if [ -n "${BUILDKITE_PULL_REQUEST:-}" ] && [ "${BUILDKITE_PULL_REQUEST}" != "false" ]; then
  IS_PR=true
fi

yaml_quote() {
  local escaped
  escaped=$(printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')
  printf '"%s"' "$escaped"
}

IMG_SKIP_Q=$(yaml_quote "$IMG_SKIP")
SKIP_URL_Q=$(yaml_quote "$SKIP_URL")

emit_retry() {
  cat <<'YAML'
    retry:
      automatic:
        - exit_status: -1
          limit: 2
        - exit_status: 255
          limit: 1
YAML
}

emit_agents() {
  local queue="$1" rc="${2:-}"
  echo "    agents:"
  echo "      queue: $(yaml_quote "$queue")"
  if [ -n "$rc" ]; then
    echo "      resource_class: $(yaml_quote "$rc")"
  fi
}

if [ -n "$RUNTYPE" ]; then
  echo "error: unknown _PIPELINE_RUNTYPE: $RUNTYPE" >&2
  exit 2
fi

if [ -n "${SKJS_CI_CLASS_OVERRIDE:-}" ]; then
  class="$SKJS_CI_CLASS_OVERRIDE"
else
  class=$(bin/ci_classify_changes.sh 2>/dev/null) || class=full
fi
case "$class" in
  docs-only | infra-only | full) ;;
  *) class=full ;;
esac

echo "steps:"
KEYS=()

case "$class" in
  docs-only)
    ;;

  infra-only)
    cat <<YAML
  - label: ":lint-roller: fast-checks (fmt + sh)"
    key: fast-checks
    timeout_in_minutes: 15
    env:
      SKIP_REPO_URL: ${SKIP_URL_Q}
YAML
    emit_agents "$QUEUE_K8S" "$RC_SMALL"
    cat <<YAML
    image: ${IMG_SKIP_Q}
YAML
    emit_retry
    cat <<'YAML'
    command: |
      set -euo pipefail
      make check-fmt
      bin/ci_clone_skip.sh
      make check-sh
YAML
    KEYS+=(fast-checks)
    ;;

  full)
    cat <<YAML
  - label: ":hammer_and_wrench: build & test (amd64)"
    key: build-amd64
    timeout_in_minutes: 45
    env:
      SKIP_CAPACITY: "8G"
      SKIP_REPO_URL: ${SKIP_URL_Q}
YAML
    emit_agents "$QUEUE_K8S" "$RC_LARGE"
    cat <<YAML
    image: ${IMG_SKIP_Q}
YAML
    emit_retry
    cat <<'YAML'
    artifact_paths:
      - "test-results/skjs.xml"
    command: |
      set -euo pipefail
      make check-fmt
      bin/ci_clone_skip.sh
      make check-sh
      mkdir -p test-results
      make test JUNITXML="$PWD/test-results/skjs.xml"
YAML
    KEYS+=(build-amd64)

    # Exercise the full suite on linux/arm64 for non-PR pushes to main and release tags.
    if { [ "$BRANCH" = "main" ] && ! $IS_PR; } || [[ "$TAG" == v* ]]; then
      cat <<YAML
  - label: ":muscle: test (arm64)"
    key: test-arm64
    timeout_in_minutes: 45
    env:
      SKIP_CAPACITY: "8G"
      SKIP_REPO_URL: ${SKIP_URL_Q}
YAML
      emit_agents "$QUEUE_ARM64" "$RC_ARM64"
      cat <<YAML
    image: ${IMG_SKIP_Q}
YAML
      emit_retry
      cat <<'YAML'
    command: |
      set -euo pipefail
      bin/ci_clone_skip.sh
      make test
YAML
      KEYS+=(test-arm64)
    fi
    ;;
esac

cat <<YAML
  - label: ":white_check_mark: all-checks"
    key: all-checks
YAML
if [ "${#KEYS[@]}" -gt 0 ]; then
  echo "    depends_on:"
  for k in "${KEYS[@]}"; do
    echo "      - $k"
  done
fi
emit_agents "$QUEUE_K8S" "$RC_TINY"
cat <<YAML
    image: ${IMG_SKIP_Q}
    command: "echo 'All CI checks passed'"
YAML
