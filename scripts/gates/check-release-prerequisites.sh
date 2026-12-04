#!/usr/bin/env bash
# Preflight of the local release audit. The preparation commands are in docs/releasing.md.
set -uo pipefail

status=0
check() {
  local requirement="$1"
  shift
  if ! "$@"; then
    printf 'Offline release prerequisite not verified: %s\n' "$requirement" >&2
    status=1
  fi
}

pinned_corepack() {
  local expected actual
  expected="$(node -p "require('./package.json').packageManager.split('@')[1]")" || return 1
  actual="$(corepack pnpm --version)" || return 1
  [ "$actual" = "$expected" ] || {
    printf 'Corepack returned pnpm %s, expected %s\n' "$actual" "$expected" >&2
    return 1
  }
}

check 'prepared writable gate caches from scripts/gates/cache-env.sh' \
  bash scripts/gates/cache-env.sh --validate
check 'the pinned Node, npm and pnpm toolchain' bash scripts/gates/check-release-toolchain.sh
check 'the hash-locked Semgrep executable on PATH' bash scripts/gates/semgrep-scan.sh --preflight
check 'Corepack with the pinned pnpm package and native binary available offline' pinned_corepack
check 'Linux visual baselines for Elements and Animation' test "$(uname -s)" = Linux
check 'cross-device TMPDIR as prepared by the release workflow and cross-device-tmpdir.sh' \
  node --input-type=module -e '
    import { accessSync, constants, statSync } from "node:fs";
    const directory = process.env.TMPDIR;
    if (!directory) throw new Error("Set TMPDIR to a writable temporary filesystem");
    accessSync(directory, constants.W_OK | constants.X_OK);
    if (!statSync(directory).isDirectory() || statSync(directory).dev === statSync(".").dev) {
      throw new Error(`TMPDIR ${directory} must be on a different filesystem from the checkout`);
    }
  '
check 'the frozen workspace install and prepared Chromium, Firefox and WebKit binaries' \
  node --input-type=module -e '
    import { accessSync, constants } from "node:fs";
    import { loadElementsPlaywright } from "./scripts/lib/elements-playwright.mjs";
    const playwright = loadElementsPlaywright();
    for (const engine of ["chromium", "firefox", "webkit"]) {
      const path = playwright[engine].executablePath();
      try {
        accessSync(path, constants.X_OK);
      } catch {
        console.error(`Prepare the ${engine} browser at ${path}`);
        process.exitCode = 1;
      }
    }
  '
exit "$status"
