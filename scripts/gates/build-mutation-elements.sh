#!/usr/bin/env bash
# Stryker invokes buildCommand without a shell. Build what the browser specs
# load from instrumented sources: the fixture tokens, the component outputs,
# the generated locale packs, the loader and the animation scenes that the
# browser config registers. Missing outputs surface as Vite's error overlay,
# which fails the initial test run. The full package build is no option: its
# generators that concatenate sources (the date picker's subdivision retry)
# duplicate Stryker's instrumentation helpers; their outputs are committed.
set -euo pipefail
# The registration closure check reads real sources, not instrumented ones.
export KIMEN_MUTATION_SANDBOX=1
pnpm --filter @kimen/tokens build
node packages/elements/scripts/generate-icons.mjs
pnpm --filter @kimen/elements exec stencil build
node packages/elements/scripts/generate-locales.mjs
node packages/elements/scripts/write-loader.mjs
pnpm --filter @kimen/animation build
