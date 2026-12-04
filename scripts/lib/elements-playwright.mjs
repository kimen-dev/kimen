import { createRequire } from 'node:module';

const requireFromElements = createRequire(
  new URL('../../packages/elements/package.json', import.meta.url),
);

export function loadElementsPlaywright() {
  return requireFromElements('playwright');
}

export function consumerBrowserLaunchOptions(engine) {
  // Use the full Chromium binary that the browser gate and preflight check.
  return engine === 'chromium' ? { channel: 'chromium', headless: true } : { headless: true };
}
