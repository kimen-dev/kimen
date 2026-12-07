#!/usr/bin/env bash
# One deterministic real-browser invocation. The caller must select exactly
# one supported engine; prerelease supplies this script from an engine × shard
# matrix (.github/workflows/release.yml).
set -uo pipefail

fail() {
  printf 'gates-browser: %s\n' "$1" >&2
  exit 1
}

USAGE='usage: gates-browser.sh <chromium|firefox|webkit> [--plan]'
[ "$#" -eq 1 ] || { [ "$#" -eq 2 ] && [ "$2" = '--plan' ]; } || fail "$USAGE"
ENGINE="$1"
PLAN_ONLY="${2:-}"
case "$ENGINE" in
  chromium | firefox | webkit) ;;
  *) fail 'engine must be exactly one of chromium, firefox, webkit' ;;
esac

# CI and the release split the elements suite across parallel jobs
# (.github/workflows/ci.yml, release.yml): KIMEN_BROWSER_SHARD=<index>/<count>
# runs that share of its files, and the smaller Chromium-only suites run once,
# in the last shard. Unset, the gate is the whole suite in one invocation
# (local readiness).
SHARD="${KIMEN_BROWSER_SHARD:-}"
SHARD_INDEX=1
SHARD_COUNT=1
if [ -n "$SHARD" ]; then
  if [[ ! "$SHARD" =~ ^([1-9][0-9]*)/([1-9][0-9]*)$ ]] || [ "${BASH_REMATCH[1]}" -gt "${BASH_REMATCH[2]}" ]; then
    fail "KIMEN_BROWSER_SHARD must be <index>/<count> with 1 <= index <= count, got '$SHARD'"
  fi
  SHARD_INDEX="${BASH_REMATCH[1]}"
  SHARD_COUNT="${BASH_REMATCH[2]}"
fi

# Scope. Unset, every suite runs (local readiness, release). CI opts a change
# into the affected scope (scripts/gates/select-affected.mjs): each suite runs
# when the project that owns it is among KIMEN_AFFECTED_PROJECTS, which Nx
# fills with the changed projects and everything that depends on them, so a
# change to @kimen/tokens reaches the elements suite through @kimen/elements.
SCOPE="${KIMEN_GATE_SCOPE:-full}"
case "$SCOPE" in
  full) ;;
  affected)
    [ "${KIMEN_AFFECTED_PROJECTS+set}" = set ] ||
      fail 'the affected scope needs KIMEN_AFFECTED_PROJECTS'
    ;;
  *) fail "KIMEN_GATE_SCOPE must be full or affected, got '$SCOPE'" ;;
esac
affected() {
  [ "$SCOPE" = full ] || [[ ",$KIMEN_AFFECTED_PROJECTS," == *",$1,"* ]]
}

# The browser suites and the projects that own them. Every workspace target
# named test-browser or test-browser-wrapper belongs to one of these
# (scripts/tests/browser-gates.test.mjs checks the inventory).
WRAPPER_PROJECTS=(@kimen/react @kimen/vue)
SUITES=()
affected @kimen/elements && SUITES+=(elements)
if [ "$SHARD_INDEX" = "$SHARD_COUNT" ] && { affected @kimen/animation || affected @kimen/tokens; }; then
  SUITES+=(animation)
fi
NEXT_SSR_SHARD="$SHARD_COUNT"
if [ "${KIMEN_REQUIRE_RELEASE_VISUALS:-}" = 1 ] && [ "$SHARD_COUNT" -gt 1 ]; then
  NEXT_SSR_SHARD=$((SHARD_COUNT - 1))
fi
if [ "$SHARD_INDEX" = "$NEXT_SSR_SHARD" ] && {
  affected @kimen/react || affected @kimen/elements || affected @kimen/next-browser-fixture
}; then
  SUITES+=(next-ssr)
fi
AFFECTED_WRAPPERS=()
# Wrapper behavioral suites (spec 034) are Chromium-scoped: the wrapped
# components already carry the three-engine matrix; the wrapper glue runs
# on the ordinary PR engine. Sharded, they run once, in the last shard, with
# the guarded renderer's and the MCP Apps surface's Chromium-only suites.
if [ "$ENGINE" = 'chromium' ] && [ "$SHARD_INDEX" = "$SHARD_COUNT" ]; then
  for project in "${WRAPPER_PROJECTS[@]}"; do
    affected "$project" && AFFECTED_WRAPPERS+=("$project")
  done
  [ "${#AFFECTED_WRAPPERS[@]}" -gt 0 ] && SUITES+=(wrappers)
  # A2UI integration specs use the catalog's browser harness.
  if affected @kimen/adapter-a2ui; then
    SUITES+=(catalog)
  else
    affected @kimen/catalog && SUITES+=(catalog)
  fi
  affected @kimen/adapter-mcp-apps && SUITES+=(adapter-mcp-apps)
  affected @kimen/mcp-server && SUITES+=(mcp-server)
fi
selected() {
  [[ " ${SUITES[*]} " == *" $1 "* ]]
}
comma_list() {
  [ "$#" -gt 0 ] || return 0
  local first="$1"
  shift
  printf '%s' "$first" "${@/#/,}"
}

# --plan names this invocation's suites as a $GITHUB_OUTPUT line and stops,
# so CI prepares a browser only for a shard that has something to run.
if [ "$PLAN_ONLY" = '--plan' ]; then
  printf 'suites=%s\n' "$(comma_list "${SUITES[@]}")"
  exit 0
fi

cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
if [ "${KIMEN_LOCAL_BROWSER_AUDIT:-}" != 1 ]; then
  if [ "${KIMEN_CACHE_ENV_READY:-}" != '1' ]; then
    exec bash scripts/gates/cache-env.sh -- bash scripts/gates/gates-browser.sh "$@"
  fi
  bash scripts/gates/cache-env.sh --validate || exit 1
fi

export KIMEN_BROWSER_ENGINE="$ENGINE"
export KIMEN_SSR=1
export NX_TUI=false

EVIDENCE_DIRECTORY="${KIMEN_WORKTREE_CACHE_ROOT:-${KIMEN_CACHE_ROOT:-${TMPDIR:-/tmp}}}/gate-evidence"
KIMEN_GATE_EVIDENCE_FILE="${KIMEN_GATE_EVIDENCE_FILE:-$EVIDENCE_DIRECTORY/current-run.tsv}"
mkdir -p "$(dirname "$KIMEN_GATE_EVIDENCE_FILE")" || fail 'current-run evidence directory could not be created'
if [ "${KIMEN_GATE_EVIDENCE_READY:-}" != '1' ]; then
  : >"$KIMEN_GATE_EVIDENCE_FILE" || fail 'current-run evidence could not be initialized'
fi
KIMEN_GATE_EVIDENCE_READY=1
export KIMEN_GATE_EVIDENCE_FILE KIMEN_GATE_EVIDENCE_READY

record_browser_evidence() {
  local origin=browser
  if [ "${KIMEN_LOCAL_BROWSER_AUDIT:-}" = 1 ]; then origin=local-browser; fi
  printf '%s\t%s\t%s\n' "$origin" "$1" "$2" >>"$KIMEN_GATE_EVIDENCE_FILE" ||
    fail 'current-run evidence could not be recorded'
}

if [ "${KIMEN_REQUIRE_RELEASE_VISUALS:-}" = 1 ]; then
  if [ "$SCOPE" != full ] || [ "$(uname -s)" != Linux ] ||
     [ "$(cat packages/elements/browser-tests/visual/ARMED)" != true ] ||
     [ "${KIMEN_REQUIRE_ANIMATION_BASELINES:-}" != 1 ]; then
    record_browser_evidence "release-visuals:$ENGINE" not-run
    fail 'Release visuals not verified. Run the full suite on Linux with the armed Elements and Animation baselines.'
  fi
  export KIMEN_RUN_VISUALS=1
  export KIMEN_RELEASE_VISUAL_RECEIPTS="$KIMEN_GATE_EVIDENCE_FILE.visual.jsonl"
  : >"$KIMEN_RELEASE_VISUAL_RECEIPTS" || fail 'visual comparison receipts could not be initialized'
fi

browser_status=0
run_browser_gate() {
  local name="$1"
  shift
  echo "── BROWSER[$ENGINE] $name"
  if "$@"; then
    record_browser_evidence "$name" green
    echo "── BROWSER[$ENGINE] $name: PASS"
  else
    record_browser_evidence "$name" red
    echo "── BROWSER[$ENGINE] $name: FAIL"
    if [ "$name" = config-typecheck ] ||
       { [ "${KIMEN_RELEASE_AUDIT:-}" != 1 ] && [ "${KIMEN_REQUIRE_RELEASE_VISUALS:-}" != 1 ]; }; then
      exit 1
    fi
    browser_status=1
  fi
}

require_execution=false
if [ "${KIMEN_REQUIRE_RELEASE_VISUALS:-}" = 1 ] || [ "${KIMEN_LOCAL_BROWSER_AUDIT:-}" = 1 ]; then
  require_execution=true
fi

confirmed_execution() {
  local name="$1" runner="$2" report="$3" count
  shift 3
  rm -f -- "$report" || return 1
  "$@" || return 1
  count="$(node scripts/gates/check-browser-execution.mjs "$runner" "$report" "$ENGINE")" || return 1
  record_browser_evidence "executed:$name:$count" green
}

confirmed_vitest_execution() {
  local name="$1" report="$2" count
  shift 2
  rm -f -- "$report" "$report.expected.json" || return 1
  KIMEN_BROWSER_COLLECTION="$report.expected.json" KIMEN_BROWSER_WORKSPACE="$PWD" \
    "$@" || return 1
  count="$(node scripts/gates/browser-evidence-manifest.mjs verify-report "$report" "$ENGINE")" ||
    return 1
  record_browser_evidence "executed:$name:$count" green
}

BROWSER_REPORTERS=(--reporter=default "--reporter=$PWD/scripts/lib/required-browser-tests.mjs")

run_vitest_gate() {
  local name="$1" target="$2" report report_key
  shift 2
  if [ "$require_execution" = true ]; then
    report_key="${name//:/-}"
    report="$KIMEN_GATE_EVIDENCE_FILE.${report_key//\//-}.json"
    run_browser_gate "$name" confirmed_vitest_execution "$name" "$report" \
      pnpm exec nx run "$target" --skipNxCache -- "$@" \
      "${BROWSER_REPORTERS[@]}" --reporter=json "--outputFile.json=$report" \
      "--reporter=$PWD/scripts/gates/vitest-browser-collection.mjs"
  else
    run_browser_gate "$name" pnpm exec nx run "$target" --skipNxCache -- "$@" "${BROWSER_REPORTERS[@]}"
  fi
}

# Nothing ran, so nothing is recorded: a suite without evidence is not green.
if [ "${#SUITES[@]}" -eq 0 ]; then
  echo "BROWSER GATE GREEN — engine=$ENGINE shard=${SHARD:-all}: no browser suite is affected"
  exit 0
fi

command -v pnpm >/dev/null || fail "pnpm not found — run 'corepack enable pnpm'"
command -v node >/dev/null || fail 'node not found'

# Configs are executable code. Validate every Stencil/Vitest/browser/mutation
# config before resolving or launching a browser process.
run_browser_gate config-typecheck pnpm exec tsc -p packages/elements/scripts/tsconfig.json --noEmit --pretty false

BROWSER_EXECUTABLE="$({
  node --input-type=module --eval '
    import { chromium, firefox, webkit } from "./packages/elements/node_modules/playwright/index.mjs";
    const engines = { chromium, firefox, webkit };
    process.stdout.write(engines[process.argv[1]].executablePath());
  ' "$ENGINE"
} 2>&1)" || {
  record_browser_evidence "browser-executable:$ENGINE" red
  fail "could not resolve the exact $ENGINE executable: $BROWSER_EXECUTABLE"
}

if [ "${KIMEN_LOCAL_BROWSER_AUDIT:-}" != 1 ]; then
  BROWSERS_ROOT="${PLAYWRIGHT_BROWSERS_PATH%/}"
  [ -n "$BROWSERS_ROOT" ] || BROWSERS_ROOT='/'
  case "$BROWSER_EXECUTABLE" in
    "$BROWSERS_ROOT"/*) ;;
    *)
      record_browser_evidence "browser-executable:$ENGINE" red
      fail "$ENGINE executable resolves outside PLAYWRIGHT_BROWSERS_PATH: $BROWSER_EXECUTABLE"
      ;;
  esac

  if [ -L "$BROWSER_EXECUTABLE" ]; then
    record_browser_evidence "browser-executable:$ENGINE" red
    fail "$ENGINE executable must not be a symbolic link: $BROWSER_EXECUTABLE"
  fi
  if [ ! -f "$BROWSER_EXECUTABLE" ] || [ ! -x "$BROWSER_EXECUTABLE" ]; then
    record_browser_evidence "browser-executable:$ENGINE" red
    fail "missing prepared $ENGINE executable under PLAYWRIGHT_BROWSERS_PATH at $BROWSER_EXECUTABLE; install with PLAYWRIGHT_BROWSERS_PATH='$PLAYWRIGHT_BROWSERS_PATH' pnpm --filter @kimen/elements exec playwright install $ENGINE"
  fi

  BROWSERS_ROOT_PHYSICAL="$(CDPATH= cd "$BROWSERS_ROOT" && pwd -P)" ||
    fail 'PLAYWRIGHT_BROWSERS_PATH could not be resolved'
  EXECUTABLE_DIRECTORY_PHYSICAL="$(CDPATH= cd "$(dirname "$BROWSER_EXECUTABLE")" && pwd -P)" ||
    fail "$ENGINE executable directory could not be resolved"
  case "$EXECUTABLE_DIRECTORY_PHYSICAL" in
    "$BROWSERS_ROOT_PHYSICAL" | "$BROWSERS_ROOT_PHYSICAL"/*) ;;
    *)
      record_browser_evidence "browser-executable:$ENGINE" red
      fail "$ENGINE executable escapes PLAYWRIGHT_BROWSERS_PATH after physical resolution"
      ;;
  esac
fi
record_browser_evidence "browser-executable:$ENGINE" green

# Browser targets are deliberately uncached: KIMEN_BROWSER_ENGINE is a runtime
# input and independent prerelease jobs must execute rather than reuse another
# engine's Nx result.
if ! selected elements; then
  record_browser_evidence "test-browser:$ENGINE${SHARD:+:$SHARD}" skipped
else
  ELEMENTS_ARGS=(--exclude='**/ssr-*.browser.spec.ts')
  if [ -n "$SHARD" ]; then ELEMENTS_ARGS+=("--shard=$SHARD"); fi
  run_vitest_gate "test-browser:$ENGINE${SHARD:+:$SHARD}" @kimen/elements:test-browser "${ELEMENTS_ARGS[@]}"
  if [ "$SHARD_INDEX" = "$SHARD_COUNT" ]; then
    KIMEN_REQUIRE_SSR_DISCOVERY=1 run_vitest_gate "test-browser-ssr:$ENGINE" \
      @kimen/elements:test-browser "--project=$ENGINE-light" ssr-
  fi
fi
if selected next-ssr; then
  run_browser_gate "test-next-browser:$ENGINE" pnpm exec nx run @kimen/react:test-next-browser --skipNxCache
fi
if [ "$ENGINE" = chromium ] && [ "$SHARD_INDEX" = "$SHARD_COUNT" ] && selected elements; then
  if [ "$require_execution" = true ]; then
    report="$KIMEN_GATE_EVIDENCE_FILE.consumer-contract.json"
    run_browser_gate consumer-contract-browser confirmed_execution consumer-contract-browser node "$report" \
      pnpm exec node scripts/gates/run-consumer-browser-fixtures.mjs "$report"
  else
    run_browser_gate consumer-contract-browser pnpm exec node scripts/gates/run-consumer-browser-fixtures.mjs
  fi
fi
if [ "$require_execution" = true ] && selected wrappers; then
  for project in "${AFFECTED_WRAPPERS[@]}"; do
    run_vitest_gate "test-browser-wrapper:${project#@kimen/}:$ENGINE" "$project:test-browser-wrapper"
  done
elif [ "$SCOPE" = full ] && selected wrappers; then
  run_browser_gate "test-browser-wrappers:$ENGINE" pnpm exec nx run-many -t test-browser-wrapper --skipNxCache -- "${BROWSER_REPORTERS[@]}"
elif selected wrappers; then
  run_browser_gate "test-browser-wrappers:$ENGINE" pnpm exec nx run-many -t test-browser-wrapper --skipNxCache \
    "--projects=$(comma_list "${AFFECTED_WRAPPERS[@]}")" -- "${BROWSER_REPORTERS[@]}"
fi
# The guarded renderer's interaction contract (spec 028 S17) needs real
# native-control activation; like the wrapper glue it runs on the ordinary
# PR engine — the controls themselves carry the three-engine matrix.
if selected animation; then
  run_vitest_gate "test-browser-animation:$ENGINE" @kimen/animation:test-browser
fi
if selected catalog; then
  run_vitest_gate "test-browser-catalog:$ENGINE" @kimen/catalog:test-browser
fi
# The packaged MCP Apps surface document (spec 030 S16–S21) is only proven
# where it runs: inside a sandboxed frame, driven by postMessage alone, under
# its own content policy. Chromium-scoped for now — its content-policy probe
# is verified on this engine only (packages/adapter-mcp-apps/COMPAT.md).
if selected adapter-mcp-apps; then
  run_vitest_gate "test-browser-adapter-mcp-apps:$ENGINE" @kimen/adapter-mcp-apps:test-browser
fi
if selected mcp-server; then
  # The dedicated Chromium config is outside Core's Node test collection.
  # Require the prepared executable here so a skipped browser cannot go green.
  if [ "${KIMEN_LOCAL_BROWSER_AUDIT:-}" = 1 ] && [ "${KIMEN_LOCAL_MCP_BLOCKED:-}" = 1 ]; then
    record_browser_evidence "test-browser-mcp-server:$ENGINE" not-run
    echo "── BROWSER[$ENGINE] MCP export: not run (blocked by sandboxed Chromium launch)"
    browser_status=1
  elif [ "$require_execution" = true ]; then
    KIMEN_REQUIRE_ANIMATION_BROWSER=1 KIMEN_SKIP_ANIMATION_BROWSER=0 KIMEN_CHROMIUM_PATH="$BROWSER_EXECUTABLE" \
      run_vitest_gate "test-browser-mcp-server:$ENGINE" @kimen/mcp-server:test-browser
  else
    run_browser_gate "test-browser-mcp-server:$ENGINE" env \
      KIMEN_REQUIRE_ANIMATION_BROWSER=1 KIMEN_SKIP_ANIMATION_BROWSER=0 KIMEN_CHROMIUM_PATH="$BROWSER_EXECUTABLE" \
      pnpm exec nx run @kimen/mcp-server:test-browser --skipNxCache --parallel=1 -- "${BROWSER_REPORTERS[@]}"
  fi
fi
if [ "${KIMEN_REQUIRE_RELEASE_VISUALS:-}" = 1 ]; then
  if node scripts/gates/check-release-visual-evidence.mjs "$ENGINE" "${SHARD:-1/1}" \
    "$KIMEN_RELEASE_VISUAL_RECEIPTS" >>"$KIMEN_GATE_EVIDENCE_FILE"; then
    record_browser_evidence "release-visuals:$ENGINE" green
  else
    record_browser_evidence "release-visuals:$ENGINE" red
    browser_status=1
  fi
fi
if [ "$browser_status" != 0 ]; then
  exit "$browser_status"
fi
echo "BROWSER GATE GREEN — engine=$ENGINE shard=${SHARD:-all} executable=$BROWSER_EXECUTABLE"
