#!/bin/bash

# CI cache for the skjs dev binaries (target/host/dev/skjs and
# target/host/dev/test) and precompiled Skip path dependencies, used by
# .circleci/config.yml and .github/workflows/arm64-test.yml:
#
#   ci_build_cache.sh key                  print a fingerprint of the dev
#                                          binaries' build inputs
#   ci_build_cache.sh deps-key             print a fingerprint of external
#                                          path dependencies + toolchain
#   ci_build_cache.sh normalize-skip-mtimes normalize ../skip/skiplang mtimes
#                                          from dependency content hash
#   ci_build_cache.sh restored             exit 0 when both dev binaries exist
#   ci_build_cache.sh restore-deps         move staged deps cache into target/
#   ci_build_cache.sh stage-deps           stage compiled deps from target/
#   ci_build_cache.sh --selftest           run offline unit tests
#
# Both `key` and `deps-key` hash the actual build-input files of skjs's
# transitive path dependencies (derived from `path = "..."` in Skargo.toml,
# covering Skargo.toml, build.sk, src/, extra/, runtime/, preamble/, and
# libbacktrace/) plus the toolchain in /usr/bin, /usr/lib, and `uname -m`.
# Neither hashes `../skip`'s git HEAD, so unrelated commits to `SkipLabs/skip`
# (docs, sql, skipruntime-ts, merge-bot, compiler) do not bust `skjs-deps-v2`
# or force recompiling std/sktest/skbigint/cli.

set -euo pipefail

SKJS_BIN=target/host/dev/skjs
TEST_BIN=target/host/dev/test
DEPS_CACHE_DIR=/tmp/skjs-deps-cache
SKIP_DIR="${SKIP_DIR:-../skip}"

# Portable path normalization for dep_dirs (GNU realpath on Linux; python3 fallback on macOS).
relpath_from_cwd() {
  if realpath -m --relative-to=. "$1" 2>/dev/null; then
    return 0
  fi
  python3 -c 'import os, sys; print(os.path.relpath(sys.argv[1], "."))' "$1"
}

# Portable SHA-256 stream helper (sha256sum on Linux; shasum -a 256 on macOS).
sha256_cmd() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$@"
  else
    shasum -a 256 "$@"
  fi
}

# Hash NUL-delimited file paths from stdin in one batched sha256 invocation.
sha256_nul_list() {
  local -a files=()
  local f
  while IFS= read -r -d '' f; do
    files+=("$f")
  done
  if [ "${#files[@]}" -gt 0 ]; then
    sha256_cmd "${files[@]}"
  fi
}

# Print skjs and its transitive path dependencies, one per line.
dep_dirs() {
  echo .
  local -a queue=(.)
  local seen=" . "
  local cur dep resolved
  while [ "${#queue[@]}" -gt 0 ]; do
    cur="${queue[0]}"
    queue=("${queue[@]:1}")
    while IFS= read -r dep; do
      [ -n "$dep" ] || continue
      resolved=$(relpath_from_cwd "$cur/$dep" 2>/dev/null) || continue
      [ -f "$resolved/Skargo.toml" ] || continue
      case "$seen" in *" $resolved "*) continue ;; esac
      seen="$seen$resolved "
      echo "$resolved"
      queue+=("$resolved")
    done < <(awk '/^\[(dev-|build-)?dependencies\]/{d=1;next} /^\[/{d=0} d && /path"? *=/{print}' "$cur/Skargo.toml" \
             | grep -oE '"?path"? *= *"[^"]+"' | sed 's/.*"\(.*\)"/\1/')
  done
}

# Hash all build-relevant files in one package directory.
# Covers Skargo.toml, build.sk, and source/build-script input subdirs:
#   src/          Skip sources
#   extra/        extra platform sources (e.g. sktest/extra/src/*.sk)
#   runtime/      prelude C/C++ runtime sources & headers
#   preamble/     prelude LLVM IR preambles
#   libbacktrace/ prelude vendored libbacktrace sources
hash_dep_dir() {
  local dir="$1" sub
  if [ -f "$dir/Skargo.toml" ]; then sha256_cmd "$dir/Skargo.toml"; fi
  if [ -f "$dir/build.sk" ]; then sha256_cmd "$dir/build.sk"; fi
  for sub in src extra runtime preamble libbacktrace; do
    if [ -d "$dir/$sub" ]; then
      find "$dir/$sub" -name .git -prune -o -type f -print0 | LC_ALL=C sort -z | sha256_nul_list
    fi
  done
}

# Content hash of all external path dependencies (every dep_dirs entry except `.`).
external_deps_content_hash() {
  local dir
  {
    for dir in $(dep_dirs); do
      [ "$dir" = "." ] && continue
      hash_dep_dir "$dir"
    done
  } | sha256_cmd | cut -d' ' -f1
}

toolchain_fingerprint() {
  local f
  uname -m
  # The toolchain skc/skargo build and link with.
  for f in /usr/bin/skc /usr/bin/skargo; do
    if [ -f "$f" ]; then sha256_cmd "$f"; else echo "missing: $f"; fi
  done
  if [ -d /usr/lib ]; then
    find /usr/lib -maxdepth 1 \( -name '*.sklib' -o -name 'lib*.a' \) -type f -print0 | LC_ALL=C sort -z | sha256_nul_list
  fi
  # The native compiler and linker skargo invokes for the host binary.
  clang --version 2>/dev/null | head -n 1 || true
  ld.lld --version 2>/dev/null | head -n 1 || true
}

key() {
  local dir
  {
    for dir in $(dep_dirs); do
      hash_dep_dir "$dir"
    done
    # skjs-only build inputs: the native runtime and (for the merged test
    # binary) the test sources.
    sha256_cmd runtime.cpp runtime.h
    if [ -d tests ]; then
      find tests -type f -name '*.sk' -print0 | LC_ALL=C sort -z | sha256_nul_list
    fi
    toolchain_fingerprint
  } | sha256_cmd | cut -d' ' -f1
}

# Fingerprint for the precompiled ../skip dependency artifacts in target/.
# Keyed on actual external dependency file contents (not `../skip` git HEAD),
# so unrelated commits to SkipLabs/skip do not invalidate cached Skip deps.
deps_key() {
  {
    external_deps_content_hash
    awk '/^\[(dev-|build-)?dependencies\]/{d=1;next} /^\[/{d=0} d' Skargo.toml
    toolchain_fingerprint
  } | sha256_cmd | cut -d' ' -f1
}

# Derive a deterministic UNIX timestamp from the external dependency content
# hash. Works on --depth=1 shallow clones and stays constant across unrelated
# commits to ../skip while shifting whenever any dependency input changes.
deps_epoch() {
  local h
  h=$(external_deps_content_hash)
  echo $(( 1700000000 + 16#${h:0:6} ))
}

# Normalize file mtimes under $SKIP_DIR/skiplang to a deterministic timestamp
# derived from external dependency contents. skargo's fingerprints hash source
# mtimes (build_runner.sk), so keeping mtimes invariant across unrelated commits
# to ../skip lets restored dependency artifacts stay Fresh across CI jobs.
normalize_skip_mtimes() {
  local ts
  ts=$(deps_epoch)
  find "$SKIP_DIR/skiplang" -type f -exec touch -d "@${ts}" {} +
}

restored() {
  if [ -x "$SKJS_BIN" ] && [ -x "$TEST_BIN" ]; then
    echo "restored cached $SKJS_BIN and $TEST_BIN"
    exit 0
  fi
  echo "no cached dev binaries for this key; building from source"
  exit 1
}

restore_deps() {
  if [ -d "$DEPS_CACHE_DIR/.fingerprints" ] && [ ! -d target ]; then
    mv "$DEPS_CACHE_DIR" target
    echo "restored precompiled Skip dependency artifacts into target/"
  else
    echo "no precompiled Skip dependency cache; building dependencies from source"
  fi
}

# Prune skjs-owned outputs from target/ and stage the remaining ../skip
# dependency artifacts into $DEPS_CACHE_DIR for save_cache.
stage_deps() {
  rm -rf "$DEPS_CACHE_DIR"
  if [ ! -d target/.fingerprints ]; then
    mkdir -p "$DEPS_CACHE_DIR"
    return 0
  fi
  rm -rf target/host/dev/skjs target/host/dev/test target/host/dev/libskjs.sklib
  find target/host/dev/deps -maxdepth 1 \( -name '*skjs*' -o -name '*__merged*' \) -exec rm -rf {} + 2>/dev/null || true
  find target/host/dev/build -maxdepth 1 -name '*skjs*' -exec rm -rf {} + 2>/dev/null || true
  find target/.fingerprints -maxdepth 1 \( -name '*skjs*' -o -name '*__merged*' \) -exec rm -rf {} + 2>/dev/null || true
  mv target "$DEPS_CACHE_DIR"
}

selftest() {
  local tmp k1 k2 d1 d2 d3 e1 e2 e3
  tmp=$(mktemp -d)
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" RETURN

  mkdir -p "$tmp/skip/skiplang/prelude/src" \
           "$tmp/skip/skiplang/prelude/runtime" \
           "$tmp/skip/skiplang/prelude/preamble" \
           "$tmp/skip/skiplang/sktest/src" \
           "$tmp/skip/skiplang/sktest/extra/src" \
           "$tmp/skip/docs" \
           "$tmp/skjs/src" \
           "$tmp/skjs/tests"

  cat <<'TOML' > "$tmp/skip/skiplang/prelude/Skargo.toml"
[package]
name = "std"
version = "0.1.0"
TOML
  echo "fun std(): void { void }" > "$tmp/skip/skiplang/prelude/src/std.sk"
  echo "/* rt */" > "$tmp/skip/skiplang/prelude/runtime/rt.c"
  echo "; preamble" > "$tmp/skip/skiplang/prelude/preamble/preamble64.ll"

  cat <<'TOML' > "$tmp/skip/skiplang/sktest/Skargo.toml"
[package]
name = "sktest"
version = "0.1.0"
[dependencies]
std = { path = "../prelude" }
TOML
  echo "fun t(): void { void }" > "$tmp/skip/skiplang/sktest/src/t.sk"
  echo "fun host(): void { void }" > "$tmp/skip/skiplang/sktest/extra/src/host.sk"

  cat <<'TOML' > "$tmp/skjs/Skargo.toml"
[package]
name = "skjs"
version = "0.1.0"
[dependencies]
std = { path = "../skip/skiplang/prelude" }
[dev-dependencies]
sktest = { path = "../skip/skiplang/sktest" }
TOML
  echo "fun main(): void { void }" > "$tmp/skjs/src/Main.sk"
  echo "fun test(): void { void }" > "$tmp/skjs/tests/Main.sk"
  echo "// rt" > "$tmp/skjs/runtime.cpp"
  echo "// h" > "$tmp/skjs/runtime.h"
  echo "unrelated doc v1" > "$tmp/skip/docs/README.md"

  (
    cd "$tmp/skjs"
    k1=$(key); d1=$(deps_key); e1=$(deps_epoch)

    # 1. Unrelated change in ../skip (docs) must not change deps_key, key, or epoch.
    echo "unrelated doc v2" > "$tmp/skip/docs/README.md"
    k2=$(key); d2=$(deps_key); e2=$(deps_epoch)
    [ "$k1" = "$k2" ] || { echo "FAIL: unrelated ../skip doc changed key" >&2; exit 1; }
    [ "$d1" = "$d2" ] || { echo "FAIL: unrelated ../skip doc changed deps_key" >&2; exit 1; }
    [ "$e1" = "$e2" ] || { echo "FAIL: unrelated ../skip doc changed deps_epoch" >&2; exit 1; }

    # 2. skjs source change must change key, but NOT deps_key or deps_epoch.
    echo "fun main(): void { _ = 1 }" > "$tmp/skjs/src/Main.sk"
    k2=$(key); d2=$(deps_key); e2=$(deps_epoch)
    [ "$k1" != "$k2" ] || { echo "FAIL: skjs src change did not change key" >&2; exit 1; }
    [ "$d1" = "$d2" ] || { echo "FAIL: skjs src change changed deps_key" >&2; exit 1; }
    [ "$e1" = "$e2" ] || { echo "FAIL: skjs src change changed deps_epoch" >&2; exit 1; }

    # 3. prelude/runtime C change must invalidate deps_key, key, and deps_epoch.
    echo "/* rt v2 */" > "$tmp/skip/skiplang/prelude/runtime/rt.c"
    d3=$(deps_key); e3=$(deps_epoch)
    [ "$d1" != "$d3" ] || { echo "FAIL: runtime change did not change deps_key" >&2; exit 1; }
    [ "$e1" != "$e3" ] || { echo "FAIL: runtime change did not change deps_epoch" >&2; exit 1; }

    # 4. sktest/extra/src change must invalidate deps_key and deps_epoch.
    echo "fun host(): void { _ = 2 }" > "$tmp/skip/skiplang/sktest/extra/src/host.sk"
    d2=$(deps_key); e2=$(deps_epoch)
    [ "$d3" != "$d2" ] || { echo "FAIL: sktest extra/src change did not change deps_key" >&2; exit 1; }
    [ "$e3" != "$e2" ] || { echo "FAIL: sktest extra/src change did not change deps_epoch" >&2; exit 1; }
  )
  echo "ci_build_cache.sh selftest: OK"
}

case "${1:-}" in
  key) key ;;
  deps-key) deps_key ;;
  deps-epoch) deps_epoch ;;
  normalize-skip-mtimes) normalize_skip_mtimes ;;
  restored) restored ;;
  restore-deps) restore_deps ;;
  stage-deps) stage_deps ;;
  --selftest) selftest ;;
  *)
    echo "usage: $0 key | deps-key | deps-epoch | normalize-skip-mtimes | restored | restore-deps | stage-deps | --selftest" >&2
    exit 2
    ;;
esac
