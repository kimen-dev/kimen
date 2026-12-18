import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import {
  actionName,
  control,
  type BlockMetadata,
  defineBlock,
  node,
  pageTitle,
  rootId,
  shell,
  text,
} from './definition.js';

const states = {
  'first-use': { icon: 'layout-dashboard', tone: 'primary-light', variant: 'primary' },
  'no-results': { icon: 'search', tone: 'neutral', variant: 'secondary' },
  'no-access': { icon: 'lock', tone: 'neutral', variant: 'secondary' },
  error: { icon: 'triangle-alert', tone: 'danger', variant: 'primary' },
} as const;

const common = {
  block: z.literal('states'),
  id: rootId,
  pageTitle: z.optional(text),
  heading: text,
  headingLevel: z.optional(z.int().check(z.minimum(2), z.maximum(6))),
  description: text,
  action: actionName,
  actionLabel: text,
};
const schema = z.discriminatedUnion('kind', [
  z.strictObject({
    ...common,
    kind: z.literal('first-use'),
    template: z.optional(z.strictObject({ action: actionName, label: text })),
  }),
  z.strictObject({ ...common, kind: z.literal('no-results'), query: z.optional(text) }),
  z.strictObject({ ...common, kind: z.literal('no-access') }),
  z.strictObject({
    ...common,
    kind: z.literal('error'),
    errorId: text,
    errorIdLabel: text,
    copyLabel: text,
    copiedLabel: z.optional(text),
    copyErrorLabel: z.optional(text),
  }),
]);

export const statesInfo = {
  rules:
    'Use pageTitle on full pages. Set headingLevel (2–6) to fit the surrounding heading outline. first-use can offer a template; no-results can interpolate query at {query}, or use a plain localized heading when query is absent; no-access offers a way to request access or leave; error requires errorId, errorIdLabel and copyLabel.',
  description: 'First use, no results, no access or a recoverable error.',
  whenToUse: 'The current content area is empty, inaccessible or failed to load.',
  whenNotToUse: 'Use field error text for a field or a toast for a passing problem.',
  tags: [
    'main',
    'section',
    'div',
    'h1',
    'h2',
    'p',
    'ki-button',
    'ki-empty-state',
    'ki-copy-button',
  ],
  icons: Object.values(states).map(({ icon }) => icon),
  example: {
    actions: ['clear-filters'],
    root: {
      action: 'clear-filters',
      actionLabel: 'Clear filters',
      block: 'states',
      description: 'Check the spelling or remove a filter.',
      heading: 'No results for “{query}”',
      kind: 'no-results',
      id: 'search-results',
      pageTitle: 'Search',
      query: 'webhok',
    },
    version: 1,
  },
} satisfies BlockMetadata<typeof schema>;

export const statesBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const { kind } = data;
  if (context.page && data.pageTitle === undefined) return 'A full States page needs pageTitle';
  const { icon, tone, variant } = states[kind];
  let heading = data.heading;
  if (kind === 'no-results' && heading.includes('{query}')) {
    const query = data.query;
    heading = query === undefined ? 'No results' : heading.replaceAll('{query}', () => query);
  }
  const children: UiSpecNode[] = [];
  if (data.pageTitle !== undefined) children.push(pageTitle(context.page, data.pageTitle));
  const actions = [control(data.actionLabel, data.action, variant)];
  if (kind === 'first-use' && data.template !== undefined) {
    actions.push(control(data.template.label, data.template.action));
  }
  const content: UiSpecNode[] = [
    {
      component: 'ki-empty-state',
      props: {
        announce: true,
        heading,
        'heading-level':
          data.headingLevel ?? (!context.page && data.pageTitle !== undefined ? 3 : 2),
        'icon-name': icon,
        size: 'sm',
        tone,
      },
      slots: { '': [data.description], actions },
    },
  ];
  if (kind === 'error') {
    const { errorId, errorIdLabel, copyLabel } = data;
    content.push(
      node(
        'div',
        [
          errorIdLabel,
          node('p', [errorId]),
          node('ki-copy-button', [], {
            label: copyLabel,
            size: 'xs',
            value: errorId,
            ...(data.copiedLabel === undefined ? {} : { 'copied-label': data.copiedLabel }),
            ...(data.copyErrorLabel === undefined
              ? {}
              : { 'copy-error-label': data.copyErrorLabel }),
          }),
        ],
        { align: 'center', direction: 'row', gap: 'xs', justify: 'center', wrap: true },
      ),
    );
  }
  children.push(node('div', content, { 'data-ki-block-layout': 'state-content' }));
  return shell(context, data.pageTitle ?? heading, 'states', children);
});
