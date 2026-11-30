import { pricingBlock } from './pricing.js';
import { settingsBlock } from './settings.js';
import { statesBlock } from './states.js';

// Keep discovery metadata out of host bundles that only render.
const registered = { pricing: pricingBlock, settings: settingsBlock, states: statesBlock };

export const blocks: ReadonlyMap<string, (typeof registered)[keyof typeof registered]> = new Map(
  Object.entries(registered),
);
