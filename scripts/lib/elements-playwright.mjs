import { createRequire } from 'node:module';
import { browserLaunchOptions } from '../../packages/elements/scripts/browser-launch-options.mjs';

const requireFromElements = createRequire(
  new URL('../../packages/elements/package.json', import.meta.url),
);

/** @returns {import('../../packages/elements/scripts/browser-launch-options.mjs').Playwright} */
export function loadElementsPlaywright() {
  return requireFromElements('playwright');
}

export { browserLaunchOptions };
export {
  declarativeShadowWrites,
  trackDeclarativeShadowWrites,
} from '../../packages/elements/scripts/ssr-dsd-write-probe.mjs';

export function consumerBrowserLaunchOptions(engine) {
  return { ...browserLaunchOptions(engine), headless: true };
}
