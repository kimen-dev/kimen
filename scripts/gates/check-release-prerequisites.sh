#!/usr/bin/env bash
# Probe browsers available to the local audit before running their suites.
set -uo pipefail

platform="$(uname -s)"
node --input-type=module - "$platform" "$@" <<'JS'
import { realpathSync } from 'node:fs';
import { consumerBrowserLaunchOptions, loadElementsPlaywright } from './scripts/lib/elements-playwright.mjs';

const [, , platform, ...requested] = process.argv;
const engines = ['chromium', 'firefox', 'webkit'];
if (requested.some((engine) => !engines.includes(engine))) {
  throw new Error('expected chromium, firefox, or webkit');
}
const playwright = loadElementsPlaywright();
for (const engine of requested.length ? requested : engines) {
  let browser;
  let executablePath;
  const failures = [];
  try {
    const launch = consumerBrowserLaunchOptions(engine);
    if (engine === 'chromium' && platform === 'Linux') {
      launch.chromiumSandbox = true;
    }
    const executable = playwright[engine].executablePath();
    // Launch through Playwright so a missing executable or system library
    // produces the same diagnostic as the browser suites.
    browser = await playwright[engine].launch({ ...launch, executablePath: executable, timeout: 8000 });
    const page = await browser.newPage();
    await page.goto('data:text/html,<title>Kimen browser check</title>', { timeout: 8000 });
    executablePath = realpathSync(executable);
  } catch (error) {
    failures.push(error.message);
  } finally {
    try {
      await browser?.close();
    } catch (error) {
      failures.push(error.message);
    }
  }
  if (failures.length) {
    console.error(`${engine}: not run (${failures.join('; ')})`);
    process.exitCode = 1;
  } else {
    console.log(`${engine}: launched ${executablePath}`);
  }
}
JS
