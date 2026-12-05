#!/usr/bin/env bash
# Pack once and, for local callers, exercise the candidate's consumers.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

audit=false
engines=(chromium)
case "$#:${1:-}" in
  0:)
    candidate="$(mktemp -d "${TMPDIR:-/tmp}/kimen-release-dry-run.XXXXXX")"
    cache="${KIMEN_CONSUMER_CACHE_DIR:?set KIMEN_CONSUMER_CACHE_DIR or run through cache-env.sh}"
    ;;
  1:[!-]*) candidate="$1" ;;
  3:--audit)
    audit=true
    trap 'printf "%s\n" "local audit — not release evidence"' EXIT
    output="$(node scripts/gates/audit-output-path.mjs "$2")"
    cache="$(node scripts/gates/audit-output-path.mjs "$3")"
    mkdir -p "$output"
    candidate="$(mktemp -d "$output/run.XXXXXX")"
    printf 'Audit output directory %s\n' "$candidate"
    engines=(chromium firefox webkit)
    ;;
  *)
    echo 'usage: gates-tarballs.sh [output-directory | --audit output-directory cache-directory]' >&2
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

if [ "$#" = 1 ]; then
  build_candidate
  exit
fi

mkdir -p "$candidate"
status=0
not_run() {
  printf '%s: not run (blocked by %s)\n' "$1" "$2"
  if [ "$status" = 0 ]; then status=1; fi
}
run_check() {
  local label="$1" log="$2" result=0
  shift 2
  "$@" >"$log" 2>&1 || result=$?
  cat "$log"
  printf '%s exit %s (%s)\n' "$label" "$result" "$log"
  if [ "$result" != 0 ]; then status="$result"; return "$result"; fi
}

if [ "$audit" = true ]; then
  export KIMEN_GATE_SCOPE=full KIMEN_RELEASE_AUDIT=1 KIMEN_LOCAL_BROWSER_AUDIT=1
  if [ "$(uname -s)" = Linux ] && [ "$(cat packages/elements/browser-tests/visual/ARMED 2>/dev/null)" = true ]; then
    export KIMEN_REQUIRE_ANIMATION_BASELINES=1 KIMEN_REQUIRE_RELEASE_VISUALS=1
  else
    printf '%s\n' 'Visual baseline comparisons: not run (blocked by armed Linux baseline environment)'
  fi
  run_check 'Workspace build' "$candidate/build.log" pnpm exec nx run-many -t build || :
  run_check 'Packaging diagnostics' "$candidate/packaging.log" pnpm run packaging || :
fi

result="$candidate/candidate-result.json"
digest=''
if build_candidate >"$result"; then
  digest="$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).candidateSha256' "$result")"
  archive="$candidate/candidate.tar"
  printf 'Retained dry-run candidate at %s (%s)\n' "$archive" "$digest"
  if [ "$audit" = true ]; then
    run_check 'Independent candidate verification' "$candidate/verify.log" \
      node scripts/release/candidate-cli.mjs verify --archive "$archive" --sha256 "$digest" || :
  fi
  run_check 'Node consumer' "$candidate/consumer-node.log" node scripts/release/candidate-cli.mjs smoke \
    --archive "$archive" --sha256 "$digest" --npm-cache "$cache/npm" || :
else
  status=$?
  if [ "$audit" = true ]; then
    not_run 'Independent candidate verification' 'candidate build'
  fi
  not_run 'Node consumer' 'candidate build'
  printf 'Candidate build exit %s.\n' "$status" >&2
fi

for engine in "${engines[@]}"; do
  if [ "$audit" = true ]; then
    if ! run_check "Browser preflight $engine" "$candidate/prerequisites-$engine.log" \
      bash scripts/gates/check-release-prerequisites.sh "$engine"; then
      not_run "Browser suite $engine" "$engine launch"
      not_run "Packed consumer $engine" "$engine launch"
      continue
    fi
    mcp_blocked=0
    if [ "$engine" = chromium ] &&
       ! run_check 'MCP export preflight' "$candidate/prerequisites-mcp-export.log" \
         bash scripts/gates/check-release-prerequisites.sh mcp-export; then
      mcp_blocked=1
      not_run 'MCP export browser suite' 'sandboxed Chromium launch'
    fi
    run_check "Browser suite $engine" "$candidate/browser-$engine.log" \
      env KIMEN_BROWSER_SHARD=1/1 KIMEN_GATE_EVIDENCE_READY=0 KIMEN_LOCAL_MCP_BLOCKED="$mcp_blocked" \
      KIMEN_GATE_EVIDENCE_FILE="$candidate/browser-$engine.tsv" bash scripts/gates/gates-browser.sh "$engine" || :
  fi
  if [ -n "$digest" ]; then
    run_check "Packed consumer $engine" "$candidate/consumer-$engine.log" \
      env KIMEN_BROWSER_ENGINE="$engine" node scripts/release/packed-consumer.mjs \
      --archive "$archive" --sha256 "$digest" --cache-dir "$cache" || :
  else
    not_run "Packed consumer $engine" 'candidate build'
  fi
done
exit "$status"
