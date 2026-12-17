import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import {
  type BlockMetadata,
  childId,
  control,
  defineBlock,
  key,
  node,
  rootId,
  shell,
  text,
} from './definition.js';
import { header, intent, part } from './page-parts.js';

const fieldBase = {
  key,
  label: text,
  value: z.optional(text),
  help: z.optional(text),
  required: z.optional(z.boolean()),
};
const choiceValue = z.string().check(z.regex(/^[a-z0-9][a-z0-9_-]{0,31}$/u));
const options = z
  .array(z.strictObject({ key: choiceValue, label: text }))
  .check(z.minLength(1), z.maxLength(8));
const field = z.discriminatedUnion('type', [
  z.strictObject({ ...fieldBase, type: z.literal('text') }),
  z.strictObject({ ...fieldBase, type: z.literal('textarea') }),
  z.strictObject({ ...fieldBase, type: z.literal('select'), options }),
  z.strictObject({ ...fieldBase, type: z.literal('radio'), options }),
  z.strictObject({
    ...fieldBase,
    type: z.literal('combobox'),
    options,
    value: z.optional(z.array(choiceValue).check(z.maxLength(8))),
  }),
]);
const schema = z.strictObject({
  block: z.literal('create-record'),
  id: rootId,
  title: text,
  breadcrumb: z.strictObject({ label: text, parent: text, href: z.optional(text) }),
  sections: z
    .array(
      z.strictObject({
        key,
        title: text,
        why: text,
        fields: z.array(field).check(z.minLength(1), z.maxLength(6)),
      }),
    )
    .check(z.minLength(1), z.maxLength(5)),
  submit: intent,
  cancel: intent,
  draft: z.optional(z.strictObject({ ...intent.shape, status: text })),
});

export const createRecordInfo = {
  description: 'A record-creation page with named field groups and a sticky action bar.',
  whenToUse: 'Create a record with several fields or consequences.',
  whenNotToUse: 'Use a dialog for a quick add or a wizard for ordered steps.',
  rules:
    'Give each field a unique key across all sections. Submit and save draft collect validated values as field-<key>.',
  tags: [
    'main',
    'section',
    'div',
    'p',
    'h2',
    'h3',
    'ki-page-header',
    'ki-breadcrumb',
    'ki-breadcrumb-item',
    'ki-form',
    'ki-input',
    'ki-textarea',
    'ki-select',
    'ki-option',
    'ki-radio-group',
    'ki-radio',
    'ki-combobox',
    'ki-button',
  ],
  icons: [],
  example: {
    version: 1,
    actions: ['create', 'cancel'],
    root: {
      block: 'create-record',
      id: 'new-workspace',
      title: 'New workspace',
      breadcrumb: { label: 'Location', parent: 'Workspaces' },
      sections: [
        {
          key: 'basics',
          title: 'Basics',
          why: 'Names appear in menus and invites.',
          fields: [{ key: 'name', type: 'text', label: 'Name', required: true }],
        },
      ],
      submit: { label: 'Create workspace', action: 'create' },
      cancel: { label: 'Cancel', action: 'cancel' },
    },
  },
} satisfies BlockMetadata<typeof schema>;

export const createRecordBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const sectionKeys = new Set<string>();
  const entries = new Map<string, string>();
  const sections: UiSpecNode[] = [];
  for (const section of data.sections) {
    if (sectionKeys.has(section.key)) return 'Section keys must be distinct';
    sectionKeys.add(section.key);
    const fields: UiSpecNode[] = [];
    for (const entry of section.fields) {
      if (entries.has(`field-${entry.key}`)) return 'Field keys must be distinct';
      const props = {
        label: entry.label,
        name: entry.key,
        required: entry.required ?? false,
        ...(entry.value !== undefined && {
          value: entry.type === 'combobox' ? JSON.stringify(entry.value) : entry.value,
        }),
        ...(entry.help !== undefined && { 'help-text': entry.help }),
      };
      let input: UiSpecNode;
      if ('options' in entry) {
        const choices = new Set(entry.options.map((item) => item.key));
        const values =
          entry.type === 'combobox'
            ? (entry.value ?? [])
            : entry.value === undefined
              ? []
              : [entry.value];
        if (
          choices.size !== entry.options.length ||
          new Set(values).size !== values.length ||
          values.some((value) => !choices.has(value))
        ) {
          return 'Choice fields need distinct options and known selected values';
        }
        const fieldTag = entry.type === 'radio' ? 'ki-radio-group' : `ki-${entry.type}`;
        const optionTag = entry.type === 'radio' ? 'ki-radio' : 'ki-option';
        input = node(
          fieldTag,
          entry.options.map((option) => ({
            ...node(optionTag, [option.label], { value: option.key }),
            id: childId(context, 'field-option', entry.key, option.key),
          })),
          { ...props, ...(entry.type === 'combobox' && { multiple: true }) },
        );
      } else {
        input = node(entry.type === 'text' ? 'ki-input' : 'ki-textarea', [], props);
      }
      const identified = part(context, `field-${entry.key}`, input);
      entries.set(`field-${entry.key}`, identified.id ?? '');
      fields.push(identified);
    }
    const introduction = node('div', [
      node(context.page ? 'h2' : 'h3', [section.title]),
      node('p', [section.why]),
    ]);
    sections.push(
      node('section', [introduction, node('div', fields, { 'data-ki-block-layout': 'fields' })], {
        'aria-label': section.title,
        'data-ki-block-layout': 'form-section',
      }),
    );
  }
  const collect = Object.fromEntries(entries);
  const actions: UiSpecNode[] = [
    part(context, 'cancel', control(data.cancel.label, data.cancel.action, 'quaternary')),
  ];
  if (data.draft !== undefined) {
    actions.unshift(
      part(context, 'draft-status', node('p', [data.draft.status], { role: 'status' })),
    );
    actions.push(
      part(context, 'save-draft', {
        ...control(data.draft.label, data.draft.action),
        collect: { ...collect },
      }),
    );
  }
  actions.push(
    part(context, 'submit', {
      ...control(data.submit.label, data.submit.action, 'primary'),
      collect,
    }),
  );
  return shell(context, data.title, 'create-record', [
    header(context, data.title, undefined, {
      breadcrumb: [
        node(
          'ki-breadcrumb',
          [
            node(
              'ki-breadcrumb-item',
              [data.breadcrumb.parent],
              data.breadcrumb.href === undefined ? undefined : { href: data.breadcrumb.href },
            ),
            node('ki-breadcrumb-item', [data.title], { current: true }),
          ],
          { label: data.breadcrumb.label },
        ),
      ],
    }),
    part(context, 'form', {
      component: 'ki-form',
      props: { 'show-actions': false },
      slots: { '': sections },
    }),
    node('div', actions, { 'data-ki-block-layout': 'form-actions' }),
  ]);
});
