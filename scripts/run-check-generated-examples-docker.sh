#!/usr/bin/env bash
#
# Convenience wrapper to run the generated examples checker inside the official
# Skip Docker image, per AGENTS.md.
#
# Usage (from repo root):
#   ./scripts/run-check-generated-examples-docker.sh [--clean]
#
# Forwards optional environment variables (TS_VERSION, OUT_DIR, CLEAN,
# ONLY_PROJECT, SKJS_PROFILE, SKJS_BIN, BASELINE_TSV, MAX_REGRESSION_PCT,
# MIN_REGRESSION_MS, GITHUB_SHA) into the container. Override SKIP_DIR or
# DOCKER_IMAGE if needed.
#
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
skip_dir="${SKIP_DIR:-${repo_root}/../skip}"
docker_image="${DOCKER_IMAGE:-skiplabs/skip:latest}"

if [[ ! -d "${skip_dir}" ]]; then
  echo "ERROR: expected Skip repo at ${skip_dir} (override with SKIP_DIR)"
  echo "Please clone https://github.com/SkipLabs/skip next to this repo."
  exit 2
fi

docker_args=()
for var in TS_VERSION OUT_DIR CLEAN ONLY_PROJECT SKJS_PROFILE SKJS_BIN \
           MAX_REGRESSION_PCT MIN_REGRESSION_MS; do
  if [[ -n "${!var:-}" ]]; then
    docker_args+=(-e "${var}=${!var}")
  fi
done

# Forward GITHUB_SHA so skargo/build.sk can resolve the commit hash even when
# invoked from a git worktree whose .git pointer targets a host path.
github_sha="${GITHUB_SHA:-$(git -C "${repo_root}" rev-parse HEAD 2>/dev/null || true)}"
if [[ -n "${github_sha}" ]]; then
  docker_args+=(-e "GITHUB_SHA=${github_sha}")
fi

# Make host-side BASELINE_TSV paths accessible inside the container.
if [[ -n "${BASELINE_TSV:-}" ]]; then
  case "${BASELINE_TSV}" in
    "${repo_root}"/*)
      docker_args+=(-e "BASELINE_TSV=/work/skjs/${BASELINE_TSV#"${repo_root}/"}")
      ;;
    /*)
      if [[ -f "${BASELINE_TSV}" ]]; then
        docker_args+=(-v "${BASELINE_TSV}:/tmp/skjs-baseline.tsv:ro" -e "BASELINE_TSV=/tmp/skjs-baseline.tsv")
      else
        docker_args+=(-e "BASELINE_TSV=${BASELINE_TSV}")
      fi
      ;;
    *)
      docker_args+=(-e "BASELINE_TSV=${BASELINE_TSV}")
      ;;
  esac
fi

docker run --rm \
  ${docker_args[@]+"${docker_args[@]}"} \
  -v "${repo_root}:/work/skjs" \
  -v "${skip_dir}:/work/skip" \
  -w /work/skjs \
  "${docker_image}" \
  ./scripts/check-generated-examples.sh "$@"


