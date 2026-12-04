import { createRequire } from 'node:module';

const requireFromElements = createRequire(
  new URL('../../packages/elements/package.json', import.meta.url),
);

export function loadElementsPlaywright() {
  return requireFromElements('playwright');
}

export { browserLaunchOptions } from '../../packages/elements/scripts/browser-launch-options.mjs';
