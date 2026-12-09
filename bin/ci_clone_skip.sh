#!/usr/bin/env bash
#
# ci_clone_skip.sh — clone the companion `skip` repository into ../skip if not
# already restored from cache, then normalize mtimes for skargo cache stability.
# Shared by CircleCI, GitHub Actions, and Buildkite.
#
# Environment variables:
#   SKIP_REPO_URL   Repository URL to clone (default: https://github.com/SkipLabs/skip)
#   SKIP_DIR        Target checkout directory (default: ../skip)

set -euo pipefail

SKIP_REPO_URL="${SKIP_REPO_URL:-https://github.com/SkipLabs/skip}"
SKIP_DIR="${SKIP_DIR:-../skip}"

if [ -d "$SKIP_DIR/.git" ]; then
  echo "Restored $SKIP_DIR from cache ($(git -C "$SKIP_DIR" rev-parse --short HEAD))."
elif [ "${SKIP_NO_SUBMODULES:-0}" = "1" ]; then
  git clone --depth=1 "$SKIP_REPO_URL" "$SKIP_DIR"
else
  git clone --depth=1 --shallow-submodules --recurse-submodules "$SKIP_REPO_URL" "$SKIP_DIR"
fi

if [ -x bin/ci_build_cache.sh ]; then
  bin/ci_build_cache.sh normalize-skip-mtimes
fi
