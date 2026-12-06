#!/usr/bin/env bash
# Verify the producer's checkout before handing its Nx outputs to other jobs.
set -euo pipefail

bash scripts/gates/gates-core.sh --group generated-sync
pnpm exec nx run-many -t build,size,test --graph="$RUNNER_TEMP/core-tasks.json"
node scripts/gates/archive-ci-build.mjs "$RUNNER_TEMP/core-tasks.json" "$RUNNER_TEMP/core-build.tar.gz"
