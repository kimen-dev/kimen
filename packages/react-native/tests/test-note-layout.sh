#!/usr/bin/env bash
# Measure the note at system text scale using the Yoga sources already shipped with React Native.
set -euo pipefail
cd "$(dirname "$0")/.."
yoga=node_modules/react-native/ReactCommon/yoga
output="$(mktemp -d)"
trap 'rm -rf "$output"' EXIT
sources=()
while IFS= read -r source; do
  sources+=("$source")
done < <(rg --files "$yoga/yoga" -g '*.cpp')

"${CXX:-c++}" -std=c++20 -I "$yoga" tests/fixtures/note-layout.cpp "${sources[@]}" -o "$output/note-layout"
KIMEN_NOTE_YOGA="$output/note-layout" pnpm exec jest --runInBand tests/note-native.test.tsx
