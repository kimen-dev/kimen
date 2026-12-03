#!/usr/bin/env bash
set -uo pipefail

# Keep scoped lint and lint-staged on the same ESLint entry point. The full
# gate prepares one Nx graph for both processes, which inherit its location.
elements=0
rest=0
pnpm run lint:eslint packages/elements "$@" || elements=$?
pnpm run lint:eslint . --ignore-pattern 'packages/elements/**' "$@" || rest=$?

if [ "$elements" -ne 0 ]; then exit "$elements"; fi
exit "$rest"
