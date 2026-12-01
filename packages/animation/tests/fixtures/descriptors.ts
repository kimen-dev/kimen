import type { SceneDescriptor } from '../../src/contracts/scene-definition.js';

const label = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const schedule = {
  duration: 2,
  steps: [
    [0, 'One'],
    [1, 'Two'],
  ],
} as const;

export const causalChain = {
  id: 'causal-chain',
  name: 'Causal chain',
  family: 'mechanisms',
  question: 'What causes what?',
  use: 'Causal links',
  avoid: 'Unordered items',
  fields: {
    causes: { kind: 'list', required: true, min: 2, max: 4, item: label },
    links: {
      kind: 'list',
      required: true,
      min: 1,
      max: 3,
      item: { kind: 'text', enum: ['positive', 'negative'] },
    },
    loop: { kind: 'text', enum: ['open', 'reinforcing', 'balancing'] },
  },
  parts: [
    { pattern: 'cause-{i}', list: 'causes' },
    { pattern: 'link-{i}', list: 'links' },
  ],
  schedule: { list: 'causes', profiles: { 2: schedule, 3: schedule, 4: schedule } },
  rules: [
    {
      kind: 'list-length-offset',
      path: 'links',
      source: 'causes',
      offset: -1,
      code: 'link-count',
      message: 'one link is needed between each pair of causes',
    },
  ] as const,
} satisfies SceneDescriptor;

export const keyPhrase = {
  id: 'key-phrase',
  name: 'Key phrase',
  family: 'ideas',
  question: 'What should I remember?',
  use: 'Emphasize a word',
  avoid: 'Multiple competing points',
  fields: {
    phrase: label,
    keyword: { kind: 'integer', required: true, min: 0 },
  },
  parts: [{ pattern: 'phrase' }],
  schedule: { profile: schedule },
  rules: [
    {
      kind: 'word-index',
      path: 'keyword',
      source: 'phrase',
      code: 'keyword-index',
      message: 'select a word in the phrase',
    },
  ],
} satisfies SceneDescriptor;
