#!/usr/bin/env bash
# Validate the built workspace and, locally, both consumers of the exact candidate.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

offline=false
engines=(chromium)
case "$#:${1:-}" in
  0:)
    candidate="$(mktemp -d "${TMPDIR:-/tmp}/kimen-release-dry-run.XXXXXX")"
    cache="${KIMEN_CONSUMER_CACHE_DIR:?set KIMEN_CONSUMER_CACHE_DIR or run through cache-env.sh}"
    offline=true
    ;;
  1:[!-]*) candidate="$1" ;;
  3:--offline | 3:--release)
    candidate="$2"
    cache="$3"
    offline=true
    if [ "$1" = --release ]; then
      engines=(chromium firefox webkit)
    fi
    ;;
  *)
    echo 'usage: gates-tarballs.sh [output-directory | {--offline|--release} output-directory cache-directory]' >&2
    exit 1
    ;;
esac

build_candidate() {
  node scripts/release/candidate-cli.mjs build \
    --mode dry-run \
    --repository-root "$PWD" \
    --output-directory "$candidate" \
    --source-sha "$(git rev-parse HEAD)"
}

if [ "$offline" = false ]; then
  build_candidate
  exit
fi

mkdir -p "$candidate"
export NPM_CONFIG_OFFLINE=true npm_config_offline=true pnpm_config_offline=true
result="$candidate/candidate-result.json"
candidate_json="$(build_candidate)"
printf '%s\n' "$candidate_json" >"$result"
digest="$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).candidateSha256' "$result")"
archive="$candidate/candidate.tar"
printf 'Retained dry-run candidate at %s (%s)\n' "$archive" "$digest"

status=0
node scripts/release/candidate-cli.mjs smoke \
  --archive "$archive" --sha256 "$digest" --npm-cache "$cache/npm" || status=$?
for engine in "${engines[@]}"; do
  engine_status=0
  log="$candidate/consumer-$engine.log"
  KIMEN_BROWSER_ENGINE="$engine" node scripts/release/packed-consumer.mjs \
    --archive "$archive" --sha256 "$digest" --cache-dir "$cache" >"$log" 2>&1 || engine_status=$?
  cat "$log"
  printf 'Packed consumer %s exit %s (%s)\n' "$engine" "$engine_status" "$log"
  if [ "$engine_status" != 0 ]; then status="$engine_status"; fi
done
exit "$status"
