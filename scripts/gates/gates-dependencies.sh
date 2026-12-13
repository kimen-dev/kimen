#!/usr/bin/env bash
# Focused quality for dependency-only pull requests. The frozen install happens
# in the workflow before this script; this gate validates consumers selected by
# Nx and retains cheap repository-wide integrity checks.
set -uo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

{ [ "$#" -eq 2 ] || { [ "$#" -eq 3 ] && [ "$3" = --built ]; }; } || {
  echo 'gates-dependencies: usage: gates-dependencies.sh <base-sha> <head-sha> [--built]' >&2
  exit 1
}
BASE_SHA="$1"
HEAD_SHA="$2"

if [ "${KIMEN_CACHE_ENV_READY:-}" != '1' ]; then
  exec bash scripts/gates/cache-env.sh -- bash scripts/gates/gates-dependencies.sh "$@"
fi
bash scripts/gates/cache-env.sh --validate || exit 1

export NX_TUI=false
export KNIP_DISABLE_RAW_TRANSFER=1
. scripts/gates/lib.sh

DEPENDENCY_EVIDENCE_DIRECTORY="${KIMEN_WORKTREE_CACHE_ROOT:-$KIMEN_CACHE_ROOT}/gate-evidence"
KIMEN_GATE_EVIDENCE_FILE="$DEPENDENCY_EVIDENCE_DIRECTORY/current-run.tsv"
mkdir -p "$DEPENDENCY_EVIDENCE_DIRECTORY" || exit 1
: >"$KIMEN_GATE_EVIDENCE_FILE" || exit 1
KIMEN_GATE_EVIDENCE_READY=1
export KIMEN_GATE_EVIDENCE_FILE KIMEN_GATE_EVIDENCE_READY

run_dependency_gate() {
  local name="$1"
  shift
  echo "── DEPENDENCY $name"
  if "$@"; then
    if [ "$name" = 'infra-tests' ] &&
      grep -Fxq $'skip\tcross-filesystem\tskipped' "$KIMEN_GATE_EVIDENCE_FILE"; then
      printf 'dependency\t%s\tpartial\n' "$name" >>"$KIMEN_GATE_EVIDENCE_FILE" || exit 1
      echo "── DEPENDENCY $name: PARTIAL (cross-filesystem check skipped)"
    else
      printf 'dependency\t%s\tgreen\n' "$name" >>"$KIMEN_GATE_EVIDENCE_FILE" || exit 1
      echo "── DEPENDENCY $name: PASS"
    fi
  else
    printf 'dependency\t%s\tred\n' "$name" >>"$KIMEN_GATE_EVIDENCE_FILE" || exit 1
    echo "── DEPENDENCY $name: FAIL"
    exit 1
  fi
}

nx_graph() (
  kimen_use_worktree_nx_graph
  pnpm exec nx graph --file=.nx/graph.json >/dev/null || return 1
  [ -s .nx/graph.json ]
)

run_dependency_gate workflows pnpm run check:workflows
run_dependency_gate format pnpm run format:check
run_dependency_gate nx-graph nx_graph
# Build every project, not only the affected ones: the repository-wide gates
# below (generated sync, public API, type-aware lint, typecheck, deadcode) read
# each workspace package through its dist types, so a dependency update that
# does not touch @kimen/catalog would otherwise lint its importers against a
# missing dist. Affected tests and budgets reuse these builds through Nx.
if [ "${3:-}" = --built ]; then
  # The workflow schedules this mode only on a successful build outcome.
  printf 'dependency\tbuild\tgreen\n' >>"$KIMEN_GATE_EVIDENCE_FILE" || exit 1
else
  run_dependency_gate build pnpm exec nx run-many -t build
fi
if [ "${3:-}" != --built ]; then
  run_dependency_gate packaging pnpm run packaging
fi
run_dependency_gate tokens-sync node scripts/gates/check-generated-sync.mjs tokens
run_dependency_gate surfaces-sync node scripts/gates/check-generated-sync.mjs surfaces
run_dependency_gate catalog-sync node scripts/gates/check-generated-sync.mjs catalog
run_dependency_gate public-api pnpm run check:api
run_dependency_gate token-contract pnpm run check:tokens
run_dependency_gate component-inventory pnpm run check:component-inventory
(
  kimen_use_worktree_nx_graph
  run_dependency_gate lint pnpm run lint
) || exit 1
run_dependency_gate styles pnpm run lint:styles
run_dependency_gate typecheck pnpm run typecheck
run_dependency_gate deadcode pnpm run deadcode
run_dependency_gate contrast pnpm --filter @kimen/tokens contrast
run_dependency_gate infra-tests pnpm run test:infra
run_dependency_gate mutation-specs pnpm run test:mutation-specs
run_dependency_gate consumer-contract pnpm exec node --test scripts/tests/consumer-contract.test.mjs
run_dependency_gate capabilities pnpm run check:capabilities
run_dependency_gate test pnpm exec nx affected -t test --base="$BASE_SHA" --head="$HEAD_SHA" --nxBail=true
run_dependency_gate size pnpm exec nx affected -t size --base="$BASE_SHA" --head="$HEAD_SHA" --nxBail=true
browser_needed="$(node scripts/gates/dependency-browser-impact.mjs --base "$BASE_SHA" --head "$HEAD_SHA")" || exit 1
if [ "$browser_needed" = 'true' ]; then
  run_dependency_gate browser env KIMEN_GATE_SCOPE=full bash scripts/gates/gates-browser.sh chromium
fi
if grep -q $'\tpartial$' "$KIMEN_GATE_EVIDENCE_FILE"; then
  echo 'DEPENDENCY CHECKS PASSED WITH SKIPS'
else
  echo 'DEPENDENCY QUALITY GREEN'
fi
echo "CURRENT-RUN EVIDENCE: $KIMEN_GATE_EVIDENCE_FILE"
