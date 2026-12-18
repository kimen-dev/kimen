import * as z from 'zod/mini';

import {
  type BlockMetadata,
  control,
  defineBlock,
  key,
  node,
  rootId,
  shell,
  text,
} from './definition.js';
import { header, intent, part } from './page-parts.js';

const schema = z.strictObject({
  block: z.literal('onboarding'),
  id: rootId,
  title: text,
  progress: z.strictObject({ label: text, summary: text }),
  hide: intent,
  states: z.strictObject({ done: text, current: text, todo: text }),
  steps: z
    .array(
      z.strictObject({
        key,
        title: text,
        description: z.optional(text),
        state: z.enum(['done', 'current', 'todo']),
        control: z.optional(intent),
      }),
    )
    .check(z.minLength(1), z.maxLength(8)),
  help: z.strictObject({
    title: text,
    description: text,
    video: intent,
    docsLabel: text,
    docs: z.optional(text),
    docsAction: z.optional(intent.shape.action),
  }),
  tour: z.optional(
    z.strictObject({
      finish: z.optional(intent.shape.action),
      steps: z
        .array(z.strictObject({ step: key, title: text, description: text }))
        .check(z.minLength(1), z.maxLength(4)),
    }),
  ),
});

export const onboardingInfo = {
  description: 'A setup checklist with progress, one next action and contextual help.',
  whenToUse: 'Guide the first days of a workspace or product.',
  whenNotToUse: 'Use a wizard for one sequential task or a tour for contextual tips.',
  rules:
    'Bind the current step. Progress derives its summary and bar from done steps. Supply progress.summary for compatibility with earlier renderers. Provide a host docs action or an allowed link.',
  tags: [
    'main',
    'section',
    'aside',
    'div',
    'p',
    'strong',
    'h2',
    'h3',
    'ol',
    'li',
    'ki-page-header',
    'ki-progress',
    'ki-badge',
    'ki-icon',
    'ki-feature-icon',
    'ki-button',
    'ki-link',
    'ki-tour',
    'ki-tour-step',
  ],
  icons: ['circle-check', 'lightbulb', 'play'],
  example: {
    version: 1,
    actions: ['hide', 'start', 'watch', 'docs'],
    root: {
      block: 'onboarding',
      id: 'setup',
      title: 'Welcome, Mars',
      progress: { label: 'Setup progress', summary: '1 of 2 steps complete' },
      hide: { label: 'Hide for now', action: 'hide' },
      states: { done: 'Complete', current: 'Current', todo: 'Not started' },
      steps: [
        { key: 'connect', title: 'Connect data', state: 'done' },
        {
          key: 'build',
          title: 'Build your first app',
          state: 'current',
          control: { label: 'Ask the agent', action: 'start' },
        },
      ],
      help: {
        title: 'Need help?',
        description: 'Tour apps, agents and data.',
        video: { label: 'Watch the tour', action: 'watch' },
        docsLabel: 'Read the docs',
        docsAction: 'docs',
      },
    },
  },
} satisfies BlockMetadata<typeof schema>;

export const onboardingBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const keys = new Set(data.steps.map(({ key }) => key));
  if (
    keys.size !== data.steps.length ||
    data.steps.filter(({ state }) => state === 'current').length > 1 ||
    data.steps.some(({ state, control }) =>
      state === 'current' ? control === undefined : state === 'done' && control !== undefined,
    )
  ) {
    return 'Use distinct steps and bind an action to the only current step';
  }
  if (data.tour?.steps.some(({ step }) => !keys.has(step)))
    return 'Tour tips must name a checklist step';
  const rank = { done: 0, current: 1, todo: 2 };
  const ordered = [...data.steps].sort((a, b) => rank[a.state] - rank[b.state]);
  const list = node(
    'ol',
    ordered.map((item, index) =>
      part(
        context,
        `step-${item.key}`,
        node(
          'li',
          [
            item.state === 'done'
              ? node('ki-icon', [], { name: 'circle-check', size: 'md' })
              : node('p', [String(index + 1)], {
                  'data-ki-block-layout': 'step-number',
                  'aria-hidden': 'true',
                }),
            node(
              'div',
              [
                node(
                  'div',
                  [
                    node('strong', [item.title]),
                    node('ki-badge', [data.states[item.state]], {
                      size: 'xs',
                      tone: item.state === 'done' ? 'success' : 'neutral',
                    }),
                  ],
                  { 'data-ki-block-layout': 'bar' },
                ),
                ...(item.description === undefined ? [] : [node('p', [item.description])]),
              ],
              { gap: 'zero' },
            ),
            ...(item.control === undefined
              ? []
              : [
                  control(
                    item.control.label,
                    item.control.action,
                    item.state === 'current' ? 'primary' : 'secondary',
                  ),
                ]),
          ],
          {
            'data-ki-block-layout': `step-${item.state}`,
            ...(data.tour?.steps.some(({ step }) => step === item.key) && { tabindex: '-1' }),
          },
        ),
      ),
    ),
    { 'data-ki-block-layout': 'checklist', role: 'list' },
  );
  const completed = ordered.filter(({ state }) => state === 'done').length;
  const progress = [
    node(
      'div',
      [
        node('p', [`${String(completed)} / ${String(ordered.length)}`]),
        control(data.hide.label, data.hide.action, 'quaternary', { size: 'xs' }),
      ],
      { 'data-ki-block-layout': 'bar' },
    ),
    part(
      context,
      'progress',
      node('ki-progress', [], {
        label: data.progress.label,
        value: completed,
        max: ordered.length,
      }),
    ),
  ];
  const { docs, docsAction, docsLabel } = data.help;
  let documentation;
  if (docs !== undefined && docsAction === undefined) {
    documentation = node('ki-link', [docsLabel], { href: docs, variant: 'neutral' });
  } else if (docsAction !== undefined && docs === undefined) {
    documentation = control(docsLabel, docsAction, 'quaternary');
  } else {
    return 'Give one documentation link or one host action';
  }
  const help = node(
    'aside',
    [
      node('ki-feature-icon', [node('ki-icon', [], { name: 'lightbulb' })], {
        tone: 'primary-light',
        size: 'md',
      }),
      node(context.page ? 'h2' : 'h3', [data.help.title]),
      node('p', [data.help.description]),
      {
        ...control(data.help.video.label, data.help.video.action),
        slots: { '': [data.help.video.label], start: [node('ki-icon', [], { name: 'play' })] },
      },
      documentation,
    ],
    { 'aria-label': data.help.title, 'data-ki-block-layout': 'panel' },
  );
  const tour =
    data.tour === undefined
      ? []
      : [
          part(context, 'tour', {
            ...node(
              'ki-tour',
              data.tour.steps.map((tip) =>
                node('ki-tour-step', [tip.description], {
                  heading: tip.title,
                  for: part(context, `step-${tip.step}`, node('li')).id ?? '',
                }),
              ),
              { open: true },
            ),
            ...(data.tour.finish !== undefined && { action: data.tour.finish }),
          }),
        ];
  return shell(context, data.title, 'onboarding', [
    node(
      'div',
      [node('div', [header(context, data.title), ...progress, list], { gap: 'xl' }), help],
      {
        'data-ki-block-layout': 'onboarding-grid',
      },
    ),
    ...tour,
  ]);
});
