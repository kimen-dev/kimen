#!/usr/bin/env bash
# Pack and validate the already-built workspace with the release candidate builder.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

case "$#:${1:-}" in
  0:)
    candidate="$(mktemp -d)"
    trap 'rm -rf -- "$candidate"' EXIT
    ;;
  1:?*) candidate="$1" ;;
  *) echo 'gates-tarballs: usage: gates-tarballs.sh [output-directory]' >&2; exit 1 ;;
esac

node scripts/release/candidate-cli.mjs build \
  --mode dry-run \
  --repository-root "$PWD" \
  --output-directory "$candidate" \
  --source-sha "$(git rev-parse HEAD)"
