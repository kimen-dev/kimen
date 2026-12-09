#!/usr/bin/env bash
# Check the candidate builders use the versions selected by setup-node and pnpm/action-setup.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

check_version() {
  local tool="$1" expected="$2" actual="$3"
  if [ "$actual" != "$expected" ]; then
    printf 'release toolchain: expected %s %s, got %s\n' "$tool" "$expected" "$actual" >&2
    exit 1
  fi
}

check_version Node "v$(cat packages/mcp-server/.node-version)" "$(node --version)"
check_version pnpm "$(node -p "require('./package.json').packageManager.split('@')[1]")" "$(pnpm --version)"
# Bundled with the exact Node release selected above.
check_version npm 11.21.3 "$(npm --version)"
