import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import {
  actionName,
  control,
  type BlockMetadata,
  defineBlock,
  fieldKey,
  key,
  node,
  pageTitle,
  shell,
  text,
} from './definition.js';

const groupIcons = ['settings', 'users', 'credit-card', 'bell', 'key-round', 'bot'] as const;
const field = { key: fieldKey, label: text };
const help = z.optional(text);
const options = z
  .array(z.strictObject({ label: text, value: key }))
  .check(z.minLength(1), z.maxLength(12));
const fields = z.discriminatedUnion('type', [
  z.strictObject({
    ...field,
    type: z.literal('text'),
    value: z.string().check(z.maxLength(300)),
    help,
    required: z.optional(z.boolean()),
  }),
  z.strictObject({ ...field, type: z.literal('switch'), checked: z.boolean(), help: text }),
  z.strictObject({ ...field, type: z.literal('choice'), value: key, help, options }),
]);
const card = z.strictObject({
  heading: text,
  save: z.strictObject({ action: actionName, label: text }),
  fields: z.array(fields).check(z.minLength(1), z.maxLength(8)),
});
const danger = z.strictObject({
  action: actionName,
  heading: text,
  description: text,
  triggerLabel: text,
  approveLabel: text,
  denyLabel: text,
  denyAction: actionName,
  closeLabel: text,
});
const schema = z.strictObject({
  block: z.literal('settings'),
  title: text,
  navLabel: text,
  navHeading: z.optional(text),
  groups: z
    .array(z.strictObject({ key, label: text, icon: z.enum(groupIcons) }))
    .check(z.minLength(1), z.maxLength(8)),
  current: key,
  navigate: actionName,
  view: z.enum(['groups', 'group']),
  back: z.strictObject({ action: actionName, label: text }),
  cards: z.array(card).check(z.minLength(1), z.maxLength(5)),
  danger: z.optional(danger),
});

type Field = z.output<typeof fields>;
type Card = z.output<typeof card>;

function fieldNode(data: Field, id: string): UiSpecNode {
  const support = data.help === undefined ? {} : { 'help-text': data.help };
  if (data.type === 'switch') {
    return {
      ...node('ki-switch', [data.label], { checked: data.checked, name: data.key, ...support }),
      id,
    };
  }
  if (data.type === 'choice') {
    return {
      ...node(
        'ki-select',
        data.options.map((option) => node('ki-option', [option.label], { value: option.value })),
        {
          label: data.label,
          name: data.key,
          value: data.value,
          ...support,
        },
      ),
      id,
    };
  }
  return {
    ...node('ki-input', [], {
      label: data.label,
      name: data.key,
      value: data.value,
      required: data.required ?? false,
      ...support,
    }),
    id,
  };
}

function settingsCard(data: Card, headingTag: string, idFor: () => string): UiSpecNode {
  const ids = data.fields.map((item) => [item, idFor()] as const);
  const controls = ids.map(([item, id]) => fieldNode(item, id));
  const collect = Object.fromEntries(ids.map(([item, id]) => [item.key, id]));
  const save = { ...control(data.save.label, data.save.action, 'primary'), collect };
  return node(
    'section',
    [
      {
        component: 'ki-card',
        slots: {
          '': controls,
          footer: [node('div', [save], { align: 'end' })],
          header: [node(headingTag, [data.heading])],
        },
      },
    ],
    { 'aria-label': data.heading, 'data-ki-block-layout': 'settings-card' },
  );
}

function dangerZone(data: z.output<typeof danger>, id: string, headingTag: string): UiSpecNode {
  return node(
    'section',
    [
      node(headingTag, [data.heading]),
      node('p', [data.description]),
      node('ki-button', [data.triggerLabel], {
        command: 'show-modal',
        commandfor: id,
        size: 'sm',
        tone: 'danger',
        type: 'button',
        variant: 'outline',
      }),
      {
        ...node(
          'ki-dialog',
          [
            {
              ...node('ki-confirmation', [], {
                action: data.action,
                'approve-label': data.approveLabel,
                consequence: data.description,
                'deny-label': data.denyLabel,
                heading: data.heading,
                tone: 'danger',
              }),
              action: { 'ki-approve': data.action, 'ki-deny': data.denyAction },
            },
          ],
          { 'close-label': data.closeLabel, heading: data.heading },
        ),
        id,
      },
    ],
    { 'aria-label': data.heading, 'data-ki-block-layout': 'danger-zone' },
  );
}

export const settingsInfo = {
  description:
    'Settings navigation with cards that save separately and a confirmation for destructive changes.',
  whenToUse: 'Workspace, account or agent settings spread across groups.',
  whenNotToUse:
    'Use an inline field for contextual preferences or a first-time setup flow for onboarding.',
  tags: [
    'main',
    'section',
    'nav',
    'div',
    'h1',
    'h2',
    'h3',
    'h4',
    'p',
    'ki-button',
    'ki-card',
    'ki-confirmation',
    'ki-dialog',
    'ki-icon',
    'ki-input',
    'ki-option',
    'ki-select',
    'ki-switch',
  ],
  icons: groupIcons,
  example: {
    actions: [
      'settings.group',
      'settings.back',
      'workspace.save',
      'notifications.save',
      'workspace.delete',
      'workspace.keep',
    ],
    root: {
      back: { action: 'settings.back', label: 'All settings' },
      block: 'settings',
      cards: [
        {
          fields: [
            {
              key: 'workspace-name',
              label: 'Name',
              required: true,
              type: 'text',
              value: 'Acme Studio',
            },
            {
              key: 'language',
              label: 'Language',
              options: [
                { label: 'English', value: 'en' },
                { label: 'Español', value: 'es' },
              ],
              type: 'choice',
              value: 'en',
            },
            {
              checked: true,
              help: 'An email every Monday with runs, spend and failures.',
              key: 'summary',
              label: 'Weekly summary',
              type: 'switch',
            },
          ],
          heading: 'Workspace',
          save: { action: 'workspace.save', label: 'Save workspace' },
        },
        {
          fields: [
            {
              checked: false,
              help: 'Get an email when a run fails.',
              key: 'notify',
              label: 'Run failures',
              type: 'switch',
            },
          ],
          heading: 'Notifications',
          save: { action: 'notifications.save', label: 'Save notifications' },
        },
      ],
      current: 'general',
      danger: {
        action: 'workspace.delete',
        approveLabel: 'Delete workspace',
        closeLabel: 'Close confirmation',
        denyAction: 'workspace.keep',
        denyLabel: 'Cancel',
        description: 'Deletes every app, agent and run in Acme Studio. This cannot be undone.',
        heading: 'Delete workspace',
        triggerLabel: 'Delete workspace…',
      },
      groups: [
        { icon: 'settings', key: 'general', label: 'General' },
        { icon: 'users', key: 'members', label: 'Members' },
        { icon: 'credit-card', key: 'billing', label: 'Billing' },
      ],
      navHeading: 'Workspace',
      navLabel: 'Settings',
      navigate: 'settings.group',
      title: 'Settings',
      view: 'group',
    },
    version: 1,
  },
} satisfies BlockMetadata<typeof schema>;

export const settingsBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const { danger: destructive } = data;
  if (
    destructive !== undefined &&
    [
      destructive.denyAction,
      data.navigate,
      data.back.action,
      ...data.cards.map((item) => item.save.action),
    ].includes(destructive.action)
  ) {
    return 'The destructive action belongs only to confirmation approval';
  }
  const groupKeys = data.groups.map((group) => group.key);
  const current = data.groups.find((group) => group.key === data.current);
  if (new Set(groupKeys).size !== groupKeys.length || current === undefined) {
    return 'Group keys must be distinct and current must name one group';
  }
  for (const { fields: items } of data.cards) {
    if (new Set(items.map((item) => item.key)).size !== items.length) {
      return 'Each field key must be unique within its card';
    }
    for (const item of items) {
      if (item.type !== 'choice') continue;
      const values = new Set(item.options.map((option) => option.value));
      if (values.size !== item.options.length || !values.has(item.value)) {
        return 'Choice values must be distinct and value must name one option';
      }
    }
  }
  const nav = node(
    'nav',
    [
      ...(data.navHeading === undefined ? [] : [node('p', [data.navHeading])]),
      ...data.groups.map((group) => {
        const button = control(group.label, data.navigate, 'quaternary', { value: group.key });
        return node(
          'div',
          [
            {
              ...button,
              slots: {
                '': [group.label],
                start: [node('ki-icon', [], { name: group.icon, size: 'sm' })],
              },
            },
          ],
          {
            'data-ki-block-layout': 'settings-item',
            ...(group.key === data.current ? { 'aria-current': 'page' } : {}),
          },
        );
      }),
    ],
    { 'aria-label': data.navLabel, 'data-ki-block-layout': 'settings-nav' },
  );
  const groupHeading = context.page ? 'h2' : 'h3';
  const cardHeading = context.page ? 'h3' : 'h4';
  let fieldNumber = 0;
  const content = node(
    'div',
    [
      node('div', [control(data.back.label, data.back.action, 'quaternary')], {
        'data-ki-block-layout': 'settings-back',
      }),
      node(groupHeading, [current.label]),
      ...data.cards.map((item) =>
        settingsCard(item, cardHeading, () => `${context.namespace}-f${String(++fieldNumber)}`),
      ),
      ...(data.danger === undefined
        ? []
        : [dangerZone(data.danger, `${context.namespace}-confirm`, cardHeading)]),
    ],
    { 'data-ki-block-layout': 'settings-content' },
  );
  return shell(context, data.title, `settings-${data.view}`, [
    pageTitle(context.page, data.title),
    node('div', [nav, content], { 'data-ki-block-layout': 'settings-grid' }),
  ]);
});
