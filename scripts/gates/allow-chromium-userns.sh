#!/usr/bin/env bash
# Ubuntu gates unprivileged user namespaces through AppArmor. On the ephemeral
# runner, allow them only for the installed Playwright Chromium path so MCP
# export can keep Chromium's sandbox enabled. The rest of the runner keeps its
# existing policy. See Chromium's apparmor-userns-restrictions.md.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

restriction=/proc/sys/kernel/apparmor_restrict_unprivileged_userns
if [[ ! -r "$restriction" || "$(cat "$restriction")" == 0 ]]; then
  exit 0
fi

browser_root="$(realpath -e "${PLAYWRIGHT_BROWSERS_PATH:?}")"
chromium="$(node --input-type=module --eval '
  import { chromium } from "./packages/elements/node_modules/playwright/index.mjs";
  process.stdout.write(chromium.executablePath());
')"
chromium="$(realpath -e "$chromium")"
# Only interpolate a literal executable path from the prepared browser cache.
if [[ ! "$chromium" =~ ^/[a-zA-Z0-9_./-]+/chrome$ || "$chromium" != "$browser_root"/* || ! -x "$chromium" ]]; then
  printf 'Cannot install the Chromium AppArmor profile for %s\n' "$chromium" >&2
  exit 1
fi

sudo apparmor_parser --replace <<EOF
abi <abi/4.0>,
include <tunables/global>

profile kimen-playwright-chromium $chromium flags=(unconfined) {
  userns,
}
EOF
