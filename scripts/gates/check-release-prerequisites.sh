#!/usr/bin/env bash
# Probe browsers available to the local audit before running their suites.
set -uo pipefail

node --input-type=module - "$@" <<'JS'
import { realpathSync } from 'node:fs';
import { consumerBrowserLaunchOptions, loadElementsPlaywright } from './scripts/lib/elements-playwright.mjs';

const [, , ...requested] = process.argv;
const engines = ['chromium', 'firefox', 'webkit'];
const capabilities = [...engines, 'mcp-export'];
if (requested.some((name) => !capabilities.includes(name))) {
  throw new Error('expected chromium, firefox, webkit, or mcp-export');
}
const playwright = loadElementsPlaywright();
for (const capability of requested.length ? requested : engines) {
  const engine = capability === 'mcp-export' ? 'chromium' : capability;
  let browser;
  let executablePath;
  const failures = [];
  try {
    const launch = consumerBrowserLaunchOptions(engine);
    if (capability === 'mcp-export') {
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
    console.error(`${capability}: not run (${failures.join('; ')})`);
    process.exitCode = 1;
  } else {
    console.log(`${capability}: launched ${executablePath}`);
  }
}
JS
