#!/usr/bin/env bash
# Gate: SAST over the vendored Semgrep ruleset (Art. X determinism).
#
# The same command in CI and on a developer machine, so a local pass and the
# required check cannot disagree about what was scanned. `.semgrep/` is pinned
# in-tree, so this needs no network at scan time.
#
# Usage: semgrep-scan.sh [--preflight]
#   Runs `semgrep` from PATH; falls back to `uvx` so a machine without it
#   installed still gets the real verdict rather than a skip.
set -uo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

SEMGREP_VERSION='1.185.0'
preflight=false
case "$#:${1:-}" in
  0:) ;;
  1:--preflight) preflight=true ;;
  *) echo 'usage: semgrep-scan.sh [--preflight]' >&2; exit 2 ;;
esac

# Semgrep initializes local state even for --version. Give each run writable
# config, logs and a version-cache path before probing either launcher.
semgrep_state=$(mktemp -d "${TMPDIR:-/tmp}/kimen-semgrep.XXXXXX") || exit 1
trap 'rm -rf -- "$semgrep_state"' EXIT
export XDG_CONFIG_HOME="$semgrep_state"
mkdir "$semgrep_state/.semgrep" || exit 1
export SEMGREP_SETTINGS_FILE="$semgrep_state/.semgrep/settings.yml"
export SEMGREP_LOG_FILE="$semgrep_state/.semgrep/semgrep.log"
export SEMGREP_VERSION_CACHE_PATH="$semgrep_state/semgrep_version"

# No network, at the start or at the end. Every `semgrep --version` and every
# `semgrep scan` asks semgrep.dev for the latest release unless told not to,
# and the required check runs with blocked egress: each of those questions
# hung until it gave up, about 100 seconds apiece, three times per run (the
# install, the version check below, the end of the scan). The ruleset is
# pinned in-tree; there is nothing to ask.
export SEMGREP_ENABLE_VERSION_CHECK=0

# `.specify`, `.agents` and `.claude` are vendored agent tooling, not shipped
# code. `.semgrep` is the ruleset itself: rule files carry code patterns as
# data, and other rules match them.
EXCLUDES=(--exclude .specify --exclude .agents --exclude .claude --exclude .semgrep)

# The engine is part of the pin. A different Semgrep on PATH can parse or
# evaluate the same vendored rules differently, so a local pass on it predicts
# nothing about the required check — which is the whole reason this script
# exists. Take it only when its version matches; otherwise run the pinned one.
installed_version() {
  command -v semgrep >/dev/null 2>&1 || return 1
  semgrep --version 2>/dev/null | head -1 | tr -d '[:space:]'
}

found="$(installed_version)"

if [ "$found" = "$SEMGREP_VERSION" ]; then
  if [ "$preflight" = true ]; then
    printf 'Semgrep %s is ready for offline release validation\n' "$found"
    exit 0
  fi
  runner=(semgrep)
elif [ "$preflight" = true ] || [ "${KIMEN_OFFLINE_RELEASE:-}" = 1 ]; then
  printf 'GATE semgrep: FAIL. The offline release requires prepared Semgrep %s on PATH. See docs/releasing.md.\n' "$SEMGREP_VERSION" >&2
  exit 1
elif command -v uvx >/dev/null 2>&1; then
  # Standalone invocations get the same private cache layout as the suite.
  runner=(bash scripts/gates/cache-env.sh -- bash -c '
    export UV_CACHE_DIR="$XDG_CACHE_HOME/uv"
    mkdir -p "$UV_CACHE_DIR" || exit 1
    exec uvx "$@"
  ' semgrep-uvx --from "semgrep==${SEMGREP_VERSION}" semgrep)
else
  echo "GATE semgrep: FAIL (need semgrep ${SEMGREP_VERSION}, or uvx to fetch it)" >&2
  echo "  on PATH: ${found:-none}" >&2
  echo "  install: pipx install semgrep==${SEMGREP_VERSION}" >&2
  exit 1
fi

"${runner[@]}" scan --config .semgrep/ --error --metrics=off "${EXCLUDES[@]}"
status=$?

if [ "$status" -ne 0 ]; then
  echo "GATE semgrep: FAIL"
  exit "$status"
fi

echo "GATE semgrep: PASS (vendored ruleset)"
