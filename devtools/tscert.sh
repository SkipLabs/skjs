#!/usr/bin/env bash
#
# devtools/tscert.sh — install (cached) and invoke a pinned TScert release.
#
# TScert (@cristianoc/tscert) is used as an advisory, model-based soundness
# guideline alongside tsc 5.7 and tsc 7 (see docs/tscert.md). It is installed
# on demand from pinned GitHub Release tarballs (with SHA-256 verification)
# into ${XDG_CACHE_HOME:-$HOME/.cache}/skjs-tscert/ so root package.json stays
# minimal and newly published releases remain usable behind npm cooldowns.
#
# Usage:
#   devtools/tscert.sh [tscert args...]   install if needed and exec tscert
#   devtools/tscert.sh --print-bin        install if needed and print binary path
#   devtools/tscert.sh --selftest         run unit tests (no network needed)
#
# Environment overrides:
#   TSCERT_BIN         path to an existing tscert executable (skips download)
#   TSCERT_CACHE_DIR   override cache root (default: ${XDG_CACHE_HOME:-$HOME/.cache}/skjs-tscert)

set -euo pipefail

TSCERT_VERSION="1.1.0"
TSCERT_REPO="cristianoc/TScert"

# Exact SHA-256 digests from GitHub Release v1.1.0 assets.
SHA256_DARWIN_ARM64="6132c341bd69c650f64748d84488b30ac5e2b83c24a53f33a4748add890d0139"
SHA256_LINUX_X64="25295465614980f0a52ae29dc72b926f8cc6833dc7b863f29b599aab18aeb2bd"

# Map (uname -s, uname -m) -> TScert platform tag.
detect_platform() {
  local os="${1:-$(uname -s)}"
  local arch="${2:-$(uname -m)}"
  case "${os}:${arch}" in
    Darwin:arm64) echo "darwin-arm64" ;;
    Linux:x86_64|Linux:amd64) echo "linux-x64" ;;
    *)
      echo "Unsupported platform for TScert ${TSCERT_VERSION}: ${os} ${arch} (supported: darwin-arm64, linux-x64)" >&2
      return 1
      ;;
  esac
}

expected_sha256() {
  case "$1" in
    darwin-arm64) echo "$SHA256_DARWIN_ARM64" ;;
    linux-x64) echo "$SHA256_LINUX_X64" ;;
    *)
      echo "No pinned SHA-256 for platform: $1" >&2
      return 1
      ;;
  esac
}

release_url() {
  local platform="$1"
  echo "https://github.com/${TSCERT_REPO}/releases/download/v${TSCERT_VERSION}/tscert-${TSCERT_VERSION}-${platform}.tgz"
}

compute_sha256() {
  local file="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$file" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$file" | awk '{print $1}'
  else
    echo "Neither sha256sum nor shasum found on PATH" >&2
    return 1
  fi
}

cache_root() {
  if [ -n "${TSCERT_CACHE_DIR:-}" ]; then
    echo "$TSCERT_CACHE_DIR"
  else
    echo "${XDG_CACHE_HOME:-$HOME/.cache}/skjs-tscert"
  fi
}

ensure_installed() {
  if [ -n "${TSCERT_BIN:-}" ]; then
    if [ ! -x "$TSCERT_BIN" ]; then
      echo "TSCERT_BIN is not executable: $TSCERT_BIN" >&2
      return 1
    fi
    echo "$TSCERT_BIN"
    return 0
  fi

  local platform
  platform=$(detect_platform)
  local install_dir
  install_dir="$(cache_root)/v${TSCERT_VERSION}-${platform}"
  local bin_path="${install_dir}/node_modules/.bin/tscert"

  if [ -x "$bin_path" ]; then
    echo "$bin_path"
    return 0
  fi

  if ! command -v curl >/dev/null 2>&1; then
    echo "curl is required to download TScert" >&2
    return 1
  fi
  if ! command -v npm >/dev/null 2>&1; then
    echo "npm is required to install TScert (Node 26.13.0 recommended)" >&2
    return 1
  fi

  local url expected actual tmpdir tgz stage_dir
  url=$(release_url "$platform")
  expected=$(expected_sha256 "$platform")

  mkdir -p "$(cache_root)"
  tmpdir=$(mktemp -d "${TMPDIR:-/tmp}/skjs-tscert-install.XXXXXX")

  tgz="${tmpdir}/tscert-${TSCERT_VERSION}-${platform}.tgz"
  echo "Downloading TScert v${TSCERT_VERSION} (${platform})..." >&2
  if ! curl -fsSL "$url" -o "$tgz"; then
    rm -rf "$tmpdir"
    return 1
  fi

  actual=$(compute_sha256 "$tgz")
  if [ "$actual" != "$expected" ]; then
    echo "SHA-256 mismatch for ${url}" >&2
    echo "  expected: ${expected}" >&2
    echo "  actual:   ${actual}" >&2
    rm -rf "$tmpdir"
    return 1
  fi

  stage_dir="${tmpdir}/install"
  mkdir -p "$stage_dir"
  echo "Installing TScert v${TSCERT_VERSION} into ${install_dir}..." >&2
  if ! npm --prefix "$stage_dir" install --no-audit --no-fund "$tgz" >&2; then
    rm -rf "$tmpdir"
    return 1
  fi

  if [ ! -x "${stage_dir}/node_modules/.bin/tscert" ]; then
    echo "Install completed but tscert binary not found under ${stage_dir}" >&2
    rm -rf "$tmpdir"
    return 1
  fi

  # Atomic swap into cache dir (fall back cleanly if another process won the race).
  if [ ! -d "$install_dir" ]; then
    mv "$stage_dir" "$install_dir" 2>/dev/null || true
  fi
  rm -rf "$tmpdir"

  if [ ! -x "$bin_path" ]; then
    echo "Failed to populate ${bin_path}" >&2
    return 1
  fi

  echo "$bin_path"
}

selftest() {
  local got
  got=$(detect_platform Darwin arm64)
  [ "$got" = "darwin-arm64" ] || { echo "FAIL: Darwin arm64 -> $got" >&2; return 1; }

  got=$(detect_platform Linux x86_64)
  [ "$got" = "linux-x64" ] || { echo "FAIL: Linux x86_64 -> $got" >&2; return 1; }

  if detect_platform Linux arm64 >/dev/null 2>&1; then
    echo "FAIL: Linux arm64 should be rejected" >&2
    return 1
  fi

  got=$(expected_sha256 darwin-arm64)
  [ "${#got}" -eq 64 ] || { echo "FAIL: darwin-arm64 sha length" >&2; return 1; }

  got=$(expected_sha256 linux-x64)
  [ "${#got}" -eq 64 ] || { echo "FAIL: linux-x64 sha length" >&2; return 1; }

  got=$(release_url linux-x64)
  [ "$got" = "https://github.com/${TSCERT_REPO}/releases/download/v${TSCERT_VERSION}/tscert-${TSCERT_VERSION}-linux-x64.tgz" ] || {
    echo "FAIL: unexpected release URL: $got" >&2
    return 1
  }

  local tmpdir fake_bin
  tmpdir=$(mktemp -d "${TMPDIR:-/tmp}/skjs-tscert-selftest.XXXXXX")

  printf 'hello' > "${tmpdir}/sample.txt"
  got=$(compute_sha256 "${tmpdir}/sample.txt")
  if [ "$got" != "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824" ]; then
    echo "FAIL: sha256 mismatch: $got" >&2
    rm -rf "$tmpdir"
    return 1
  fi

  fake_bin="${tmpdir}/fake-tscert"
  printf '#!/bin/sh\necho ok\n' > "$fake_bin"
  chmod +x "$fake_bin"
  got=$(TSCERT_BIN="$fake_bin" ensure_installed)
  rm -rf "$tmpdir"
  [ "$got" = "$fake_bin" ] || { echo "FAIL: TSCERT_BIN override -> $got" >&2; return 1; }

  echo "devtools/tscert.sh: selftest passed"
}

main() {
  case "${1:-}" in
    --selftest)
      selftest
      ;;
    --print-bin)
      ensure_installed
      ;;
    *)
      local bin
      bin=$(ensure_installed)
      exec "$bin" "$@"
      ;;
  esac
}

main "$@"
