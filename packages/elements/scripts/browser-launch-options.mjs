/** @typedef {typeof import('playwright')} Playwright */

/**
 * Chromium preflight validates the full browser, which uses a separate
 * executable from Playwright's default Chromium Headless Shell.
 * @param {string} engine
 * @returns {{ channel: 'chromium' } | undefined}
 */
export function browserLaunchOptions(engine) {
  return engine === 'chromium' ? { channel: 'chromium' } : undefined;
}
