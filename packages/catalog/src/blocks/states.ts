import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import {
  actionName,
  control,
  type BlockMetadata,
  defineBlock,
  node,
  pageTitle,
  shell,
  text,
} from './definition.js';

const states = {
  'first-use': { icon: 'layout-dashboard', tone: 'primary-light', variant: 'primary' },
  'no-results': { icon: 'search', tone: 'neutral', variant: 'secondary' },
  'no-access': { icon: 'lock', tone: 'neutral', variant: 'secondary' },
  error: { icon: 'triangle-alert', tone: 'danger', variant: 'primary' },
} as const;

const schema = z.strictObject({
  block: z.literal('states'),
  kind: z.enum(['first-use', 'no-results', 'no-access', 'error']),
  pageTitle: z.optional(text),
  heading: text,
  description: text,
  query: z.optional(text),
  action: actionName,
  actionLabel: text,
  template: z.optional(z.strictObject({ action: actionName, label: text })),
  errorId: z.optional(text),
  errorIdLabel: z.optional(text),
  copyLabel: z.optional(text),
  copiedLabel: z.optional(text),
  copyErrorLabel: z.optional(text),
});

export const statesInfo = {
  description: 'First use, no results, no access or a recoverable error.',
  whenToUse: 'The current content area is empty, inaccessible or failed to load.',
  whenNotToUse: 'Use field error text for a field or a toast for a passing problem.',
  tags: ['main', 'section', 'div', 'h1', 'h2', 'ki-button', 'ki-empty-state', 'ki-copy-button'],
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
      pageTitle: 'Search',
      query: 'webhok',
    },
    version: 1,
  },
} satisfies BlockMetadata<typeof schema>;

export const statesBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const { kind, errorId, errorIdLabel, copyLabel } = data;
  if (context.page && data.pageTitle === undefined) return 'A full States page needs pageTitle';
  if (data.template !== undefined && kind !== 'first-use') return 'template belongs to first-use';
  if (data.query !== undefined && kind !== 'no-results') return 'query belongs to no-results';
  const errorOnly = [errorId, errorIdLabel, copyLabel, data.copiedLabel, data.copyErrorLabel];
  if (kind !== 'error' && errorOnly.some((value) => value !== undefined)) {
    return 'Clipboard and error ID slots belong to the error state';
  }
  const { icon, tone, variant } = states[kind];
  const heading =
    data.query === undefined
      ? data.heading
      : data.heading.replaceAll('{query}', () => data.query ?? '');
  const children: UiSpecNode[] = [];
  if (data.pageTitle !== undefined) children.push(pageTitle(context.page, data.pageTitle));
  const actions = [control(data.actionLabel, data.action, variant)];
  if (data.template !== undefined) {
    actions.push(control(data.template.label, data.template.action));
  }
  const content: UiSpecNode[] = [
    {
      component: 'ki-empty-state',
      props: {
        announce: true,
        heading,
        'heading-level': !context.page && data.pageTitle !== undefined ? 3 : 2,
        'icon-name': icon,
        size: 'sm',
        tone,
      },
      slots: { '': [data.description], actions },
    },
  ];
  if (kind === 'error') {
    if (errorId === undefined || errorIdLabel === undefined || copyLabel === undefined) {
      return 'An error needs errorId, errorIdLabel and copyLabel';
    }
    content.push(
      node(
        'div',
        [
          `${errorIdLabel} ${errorId}`,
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
        { align: 'center', direction: 'row', justify: 'center', wrap: true },
      ),
    );
  }
  children.push(node('div', content, { 'data-ki-block-layout': 'state-content' }));
  return shell(context, data.pageTitle ?? heading, 'states', children);
});
