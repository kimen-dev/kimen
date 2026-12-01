import { agentWorkspaceBlock } from './agent-workspace.js';
import { chatWelcomeBlock } from './chat-welcome.js';
import { createRecordBlock } from './create-record.js';
import { dashboardBlock } from './dashboard.js';
import { listDetailBlock } from './list-detail.js';
import { onboardingBlock } from './onboarding.js';
import { reportBlock } from './report.js';
import { pricingBlock } from './pricing.js';
import { settingsBlock } from './settings.js';
import { statesBlock } from './states.js';

// Keep discovery metadata out of host bundles that only render.
const registered = {
  'agent-workspace': agentWorkspaceBlock,
  'chat-welcome': chatWelcomeBlock,
  'create-record': createRecordBlock,
  dashboard: dashboardBlock,
  'list-detail': listDetailBlock,
  onboarding: onboardingBlock,
  report: reportBlock,
  pricing: pricingBlock,
  settings: settingsBlock,
  states: statesBlock,
};

export const blocks: ReadonlyMap<string, (typeof registered)[keyof typeof registered]> = new Map(
  Object.entries(registered),
);
