#!/usr/bin/env bash
#
# ci_sync_repos.sh — thin wrapper around Skip's bidirectional sync helper
# (../skip/bin/ci_sync_repos.sh), mirroring bin/merge-bot.sh so skjs does not
# duplicate sync logic.
#
# Usage: bin/ci_sync_repos.sh --mode {to-upstream|from-upstream} [args...]

set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SKJS_ROOT=$(cd "$SCRIPT_DIR/.." && pwd)
SKIP_DIR="${SKIP_DIR:-$SKJS_ROOT/../skip}"
SYNC_SCRIPT="$SKIP_DIR/bin/ci_sync_repos.sh"

if [ ! -x "$SYNC_SCRIPT" ]; then
  if [ -x "$SCRIPT_DIR/ci_clone_skip.sh" ]; then
    SKIP_NO_SUBMODULES=1 SKIP_DIR="$SKIP_DIR" "$SCRIPT_DIR/ci_clone_skip.sh"
  fi
fi

if [ ! -x "$SYNC_SCRIPT" ]; then
  echo "error: skip sync script not found at $SYNC_SCRIPT" >&2
  echo "set SKIP_DIR to your skip checkout (default: $SKIP_DIR)" >&2
  exit 1
fi

exec "$SYNC_SCRIPT" --repo skjs "$@"
