import { agentWorkspaceInfo } from './agent-workspace.js';
import { chatWelcomeInfo } from './chat-welcome.js';
import { createRecordInfo } from './create-record.js';
import { dashboardInfo } from './dashboard.js';
import { listDetailInfo } from './list-detail.js';
import { onboardingInfo } from './onboarding.js';
import { reportInfo } from './report.js';
import * as z from 'zod/mini';

import { blocks } from './registered.js';
import { pricingInfo } from './pricing.js';
import { settingsInfo } from './settings.js';
import { statesInfo } from './states.js';

const metadata = [
  ['agent-workspace', agentWorkspaceInfo],
  ['chat-welcome', chatWelcomeInfo],
  ['create-record', createRecordInfo],
  ['dashboard', dashboardInfo],
  ['list-detail', listDetailInfo],
  ['onboarding', onboardingInfo],
  ['pricing', pricingInfo],
  ['report', reportInfo],
  ['settings', settingsInfo],
  ['states', statesInfo],
] as const;

/** Guidance for choosing a registered page pattern and the parts it requires. */
export interface BlockSummary {
  readonly id: string;
  readonly description: string;
  readonly whenToUse: string;
  readonly whenNotToUse: string;
  readonly components: readonly string[];
  readonly icons: readonly string[];
  readonly rules: string;
}

/** One closed slot contract and a full example containing its declared actions. */
export interface BlockDescription extends BlockSummary {
  readonly slotSchema: Readonly<Record<string, unknown>>;
  readonly example: {
    readonly version: 1;
    readonly actions: readonly string[];
    readonly root: Readonly<Record<string, unknown>> & { readonly block: string };
  };
}

/** Lists the registered patterns in identifier order. */
export function listBlocks(): readonly BlockSummary[] {
  return metadata.map(([id, { description, whenToUse, whenNotToUse, tags, icons, rules }]) => ({
    components: [...tags],
    description,
    icons: [...icons],
    id,
    rules,
    whenNotToUse,
    whenToUse,
  }));
}

/** Describes a known block with its JSON Schema and an independent copy of its example. */
export function getBlock(id: string): BlockDescription | undefined {
  const definition = blocks.get(id);
  const info = metadata.find(([name]) => name === id)?.[1];
  if (definition === undefined || info === undefined) return undefined;
  const slotSchema = z.toJSONSchema(definition.schema);
  delete slotSchema.$schema;
  const { description, example, icons, tags, whenToUse, whenNotToUse, rules } = info;
  return {
    components: [...tags],
    description,
    example: structuredClone(example),
    icons: [...icons],
    id,
    rules,
    slotSchema,
    whenNotToUse,
    whenToUse,
  };
}
