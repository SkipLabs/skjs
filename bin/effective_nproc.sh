#!/usr/bin/env bash
# Print the effective CPU count available to this process, respecting Linux
# cgroup v2 and v1 CPU quotas. Plain `nproc` returns the bare-metal host CPU
# count inside containers (e.g. 32 on CircleCI large.gen2 with a 4-vCPU quota),
# causing severe oversubscription when passed to `-j`.
#
# Usage:
#   bin/effective_nproc.sh             print effective CPU count (>= 1)
#   bin/effective_nproc.sh --selftest  run unit tests (used by `make check-sh`)

set -euo pipefail

host_nproc() {
  if command -v nproc >/dev/null 2>&1; then
    nproc
  elif command -v sysctl >/dev/null 2>&1; then
    sysctl -n hw.ncpu
  else
    echo 4
  fi
}

# Pure helper: compute effective CPUs from (host, v2_max_line, v1_quota, v1_period).
compute_effective_nproc() {
  local host="$1"
  local v2_line="${2:-}"
  local v1_quota="${3:-}"
  local v1_period="${4:-}"
  local quota_cpus=""

  if [ -n "$v2_line" ]; then
    local q p
    read -r q p <<< "$v2_line"
    if [ "${q:-}" != "max" ] && [[ "${q:-}" =~ ^[0-9]+$ ]] && [[ "${p:-}" =~ ^[1-9][0-9]*$ ]]; then
      quota_cpus=$(( (q + p - 1) / p ))
      if [ "$quota_cpus" -lt 1 ]; then quota_cpus=1; fi
    fi
  fi

  if [ -z "$quota_cpus" ] && [[ "${v1_quota:-}" =~ ^[0-9]+$ ]] && [[ "${v1_period:-}" =~ ^[1-9][0-9]*$ ]]; then
    quota_cpus=$(( (v1_quota + v1_period - 1) / v1_period ))
    if [ "$quota_cpus" -lt 1 ]; then quota_cpus=1; fi
  fi

  if [ -n "$quota_cpus" ] && [ "$quota_cpus" -lt "$host" ]; then
    echo "$quota_cpus"
  else
    echo "$host"
  fi
}

effective_nproc() {
  local host v2_line="" v1_quota="" v1_period=""
  host=$(host_nproc)
  if [ -r /sys/fs/cgroup/cpu.max ]; then
    v2_line=$(cat /sys/fs/cgroup/cpu.max 2>/dev/null || true)
  elif [ -r /sys/fs/cgroup/cpu/cpu.cfs_quota_us ] && [ -r /sys/fs/cgroup/cpu/cpu.cfs_period_us ]; then
    v1_quota=$(cat /sys/fs/cgroup/cpu/cpu.cfs_quota_us 2>/dev/null || true)
    v1_period=$(cat /sys/fs/cgroup/cpu/cpu.cfs_period_us 2>/dev/null || true)
  fi
  compute_effective_nproc "$host" "$v2_line" "$v1_quota" "$v1_period"
}

selftest() {
  local got
  assert_eq() {
    local expected="$1" actual="$2" label="$3"
    if [ "$expected" != "$actual" ]; then
      echo "FAIL ($label): expected '$expected', got '$actual'" >&2
      exit 1
    fi
  }

  got=$(compute_effective_nproc 32 "400000 100000" "" "")
  assert_eq 4 "$got" "cgroup v2 4-vCPU quota on 32-CPU host"

  got=$(compute_effective_nproc 32 "max 100000" "" "")
  assert_eq 32 "$got" "cgroup v2 unlimited"

  got=$(compute_effective_nproc 32 "50000 100000" "" "")
  assert_eq 1 "$got" "cgroup v2 fractional < 1 clamps to 1"

  got=$(compute_effective_nproc 2 "400000 100000" "" "")
  assert_eq 2 "$got" "cgroup v2 quota > host clamps to host"

  got=$(compute_effective_nproc 32 "" "400000" "100000")
  assert_eq 4 "$got" "cgroup v1 4-vCPU quota"

  got=$(compute_effective_nproc 32 "" "-1" "100000")
  assert_eq 32 "$got" "cgroup v1 unlimited (-1)"

  got=$(compute_effective_nproc 8 "" "" "")
  assert_eq 8 "$got" "no cgroup falls back to host"

  echo "effective_nproc.sh selftest: all passed"
}

case "${1:-}" in
  "") effective_nproc ;;
  --selftest) selftest ;;
  *)
    echo "usage: $0 [--selftest]" >&2
    exit 2
    ;;
esac
