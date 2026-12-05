#!/usr/bin/env bash
# Validate the built workspace and, locally, both consumers of the exact candidate.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

offline=false
release=false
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
      release=true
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

if [ "$release" = true ]; then
  candidate="$(node scripts/gates/audit-output-path.mjs "$candidate")"
  cache="$(node scripts/gates/audit-output-path.mjs "$cache")"
fi
mkdir -p "$candidate"
export NPM_CONFIG_OFFLINE=true npm_config_offline=true pnpm_config_offline=true
status=0
evidence=''
audit_step() {
  if [ -n "$evidence" ]; then
    printf 'release\t%s\t%s\n' "$1" "$2" >>"$evidence/audit.tsv"
  fi
}
not_run() {
  printf '%s: not run (%s)\n' "$1" "$2"
  audit_step "$1" not-run
  if [ "$status" = 0 ]; then status=1; fi
}
run_audit() {
  local label="$1" log="$2" outcome=green
  shift 2
  check_status=0
  "$@" >"$log" 2>&1 || check_status=$?
  cat "$log"
  printf '%s exit %s (%s)\n' "$label" "$check_status" "$log"
  if [ "$check_status" != 0 ]; then
    status="$check_status"
    outcome=red
  fi
  audit_step "$label" "$outcome"
}

record_release_verdict() {
  if [ "$status" = 0 ]; then
    printf 'release\trelease-audit\tgreen\n' >"$evidence/verdict.tsv"
  else
    printf 'release\trelease-audit\tred\n' >"$evidence/verdict.tsv"
    printf 'Release audit not verified (%s)\n' "$evidence"
  fi
}

if [ "$release" = true ]; then
  export KIMEN_OFFLINE_RELEASE=1 COREPACK_ENABLE_NETWORK=0 UV_OFFLINE=1 PIP_NO_INDEX=1
  export KIMEN_GATE_SCOPE=full KIMEN_RELEASE_AUDIT=1 KIMEN_REQUIRE_ANIMATION_BASELINES=1 KIMEN_REQUIRE_RELEASE_VISUALS=1
  evidence="$(mktemp -d "$candidate/evidence.XXXXXX")"
  run_audit 'Offline release prerequisites' "$candidate/prerequisites.log" \
    bash scripts/gates/check-release-prerequisites.sh
  if [ "$status" != 0 ]; then
    for label in 'Core suites' 'Candidate build' 'Independent candidate verification' 'Node consumer' \
      'Compose release evidence' 'Capability evidence'; do
      not_run "$label" 'offline prerequisites failed'
    done
    for engine in "${engines[@]}"; do
      not_run "Browser suite $engine" 'offline prerequisites failed'
      not_run "Packed consumer $engine" 'offline prerequisites failed'
    done
    record_release_verdict
    exit "$status"
  fi
  run_audit 'Core suites' "$candidate/core.log" env KIMEN_GATE_EVIDENCE_READY=0 \
    KIMEN_GATE_EVIDENCE_FILE="$evidence/core.tsv" bash scripts/gates/gates-core.sh
  # A build or another core prerequisite can fail before the packaging step.
  # Still report the independent checks on the workspace output available.
  if [ "$status" != 0 ] && ! grep -Fxq '── CORE packaging' "$candidate/core.log"; then
    run_audit 'Packaging diagnostics' "$candidate/packaging.log" pnpm run packaging
  fi
fi

result="$candidate/candidate-result.json"
digest=''
if build_candidate >"$result"; then
  audit_step 'Candidate build' green
  if [ "$release" = true ]; then
    printf 'core\trelease-tarballs\tgreen\n' >>"$evidence/core.tsv"
  fi
  digest="$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).candidateSha256' "$result")"
  archive="$candidate/candidate.tar"
  printf 'Retained dry-run candidate at %s (%s)\n' "$archive" "$digest"
  if [ "$release" = true ]; then
    run_audit 'Independent candidate verification' "$candidate/verify.log" \
      node scripts/release/candidate-cli.mjs verify --archive "$archive" --sha256 "$digest"
  fi
  run_audit 'Node consumer' "$candidate/consumer-node.log" node scripts/release/candidate-cli.mjs smoke \
    --archive "$archive" --sha256 "$digest" --npm-cache "$cache/npm"
else
  status=$?
  audit_step 'Candidate build' red
  if [ "$release" = true ]; then
    printf 'core\trelease-tarballs\tred\n' >>"$evidence/core.tsv"
    not_run 'Independent candidate verification' 'candidate build failed'
  fi
  not_run 'Node consumer' 'candidate build failed'
  printf 'Candidate build exit %s.\n' "$status" >&2
fi

browser_evidence=()
for engine in "${engines[@]}"; do
  if [ "$release" = true ]; then
    browser_evidence+=("$evidence/$engine.tsv")
    # One shard covers the same files locally as the union of the release shards.
    run_audit "Browser suite $engine" "$candidate/browser-$engine.log" \
      env KIMEN_BROWSER_SHARD=1/1 KIMEN_GATE_EVIDENCE_READY=0 \
      KIMEN_GATE_EVIDENCE_FILE="$evidence/$engine.tsv" bash scripts/gates/gates-browser.sh "$engine"
  fi
  if [ -n "$digest" ]; then
    run_audit "Packed consumer $engine" "$candidate/consumer-$engine.log" \
      env KIMEN_BROWSER_ENGINE="$engine" node scripts/release/packed-consumer.mjs \
      --archive "$archive" --sha256 "$digest" --cache-dir "$cache"
  else
    not_run "Packed consumer $engine" 'candidate build failed'
  fi
done
if [ "$release" = true ]; then
  run_audit 'Compose release evidence' "$candidate/compose-evidence.log" \
    node scripts/release/compose-gate-evidence.mjs --core "$evidence/core.tsv" \
    --output "$evidence/release-gates.tsv" "${browser_evidence[@]}"
  if [ "$check_status" = 0 ]; then
    run_audit 'Capability evidence' "$candidate/capability-evidence.log" \
      node scripts/gates/check-capabilities.mjs --write-evidence "$evidence/capabilities.json" \
      --gate-evidence "$evidence/release-gates.tsv"
  else
    not_run 'Capability evidence' 'release evidence could not be composed'
  fi
  record_release_verdict
fi
exit "$status"
