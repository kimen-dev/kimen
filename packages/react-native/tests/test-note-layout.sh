#!/usr/bin/env bash
# Measure the note at system text scale using the Yoga sources already shipped with React Native.
set -euo pipefail
cd "$(dirname "$0")/.."
yoga=node_modules/react-native/ReactCommon/yoga
compiler="${CXX:-c++}"

without_yoga() {
  local reason="$1"
  shift
  printf 'Skipping the 200%% note layout test because %s.\n' "$reason"
  KIMEN_NOTE_YOGA='' KIMEN_NOTE_YOGA_UNAVAILABLE="$reason" pnpm exec jest --runInBand "$@"
}

if ! command -v "$compiler" >/dev/null ||
   ! printf '' | "$compiler" -std=c++20 -x c++ -fsyntax-only - >/dev/null 2>&1; then
  without_yoga 'a C++20 compiler is unavailable' "$@"
  exit
fi
if [ ! -f "$yoga/yoga/Yoga.h" ]; then
  without_yoga 'the installed React Native does not include Yoga sources' "$@"
  exit
fi
if ! output="$(mktemp -d "${TMPDIR:-/tmp}/kimen-note-yoga.XXXXXX" 2>/dev/null)"; then
  without_yoga 'a writable temporary directory is unavailable' "$@"
  exit
fi
trap 'rm -rf "$output"' EXIT
sources=()
while IFS= read -r source; do
  sources+=("$source")
done < <(find "$yoga/yoga" -type f -name '*.cpp')

"$compiler" -std=c++20 -I "$yoga" tests/fixtures/note-layout.cpp "${sources[@]}" -o "$output/note-layout"
KIMEN_NOTE_YOGA="$output/note-layout" pnpm exec jest --runInBand "$@"
