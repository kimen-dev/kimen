#!/usr/bin/env bash
# Run from the repository root, as directed by the Spec Kit hook command.
set -uo pipefail

if command -v node >/dev/null 2>&1 &&
  result=$(node scripts/specs/allocate.mjs "$@") &&
  node -e '
    try {
      const directory = JSON.parse(process.argv[1])?.SPECIFY_FEATURE_DIRECTORY;
      if (typeof directory !== "string" || !directory.trim()) process.exitCode = 1;
    } catch {
      process.exitCode = 1;
    }
  ' -- "$result"; then
  printf '%s\n' "$result"
else
  printf '%s\n' '[specify] Warning: Spec allocation unavailable. Continue with normal Spec Kit directory resolution.' >&2
fi
