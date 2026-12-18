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
const option = z.strictObject({ key: choiceValue, label: text });
const options = z.array(option).check(z.minLength(1), z.maxLength(8));
const field = z.discriminatedUnion('type', [
  z.strictObject({ ...fieldBase, type: z.literal('text') }),
  z.strictObject({ ...fieldBase, type: z.literal('textarea') }),
  z.strictObject({ ...fieldBase, type: z.literal('select'), options }),
  z.strictObject({ ...fieldBase, type: z.literal('radio'), options }),
  z.strictObject({
    ...fieldBase,
    type: z.literal('combobox'),
    options: z
      .array(z.strictObject({ ...option.shape, description: z.optional(text) }))
      .check(z.minLength(1), z.maxLength(8)),
    placeholder: z.optional(text),
    value: z.optional(z.array(choiceValue).check(z.maxLength(8))),
  }),
  z.strictObject({
    ...fieldBase,
    type: z.literal('switch'),
    value: z.optional(z.boolean()),
    required: z.optional(z.literal(false)),
  }),
]);

// An intentionally closed object schema. Expand it into the authored Form's
// ordinary controls so its fields retain the same guarded collection and IDs.
const schemaFieldBase = { title: z.optional(text), description: z.optional(text) };
const schemaField = z.discriminatedUnion('type', [
  z.strictObject({
    ...schemaFieldBase,
    type: z.literal('string'),
    default: z.optional(text),
    enum: z.optional(z.array(choiceValue).check(z.minLength(1), z.maxLength(8))),
    enumNames: z.optional(z.array(text).check(z.minLength(1), z.maxLength(8))),
  }),
  z.strictObject({
    ...schemaFieldBase,
    type: z.literal('boolean'),
    default: z.optional(z.boolean()),
  }),
]);
const objectSchema = z.strictObject({
  type: z.literal('object'),
  properties: z.record(key, schemaField),
  required: z.optional(z.array(key).check(z.maxLength(6))),
});
const schemaReference = z.strictObject({
  $ref: z.string().check(z.regex(/^#\/defs\/[a-z][a-z0-9_-]{0,31}$/u)),
});
const sectionBase = { key, title: text, why: text };
const section = z.union([
  z.strictObject({ ...sectionBase, fields: z.array(field).check(z.minLength(1), z.maxLength(6)) }),
  z.strictObject({ ...sectionBase, schema: z.union([objectSchema, schemaReference]) }),
]);
const schema = z.strictObject({
  block: z.literal('create-record'),
  id: rootId,
  title: text,
  breadcrumb: z.strictObject({ label: text, parent: text, href: z.optional(text) }),
  sections: z.array(section).check(z.minLength(1), z.maxLength(5)),
  defs: z.optional(z.record(key, objectSchema)),
  submit: intent,
  cancel: intent,
  draft: z.optional(z.strictObject({ ...intent.shape, status: text })),
});

export const createRecordInfo = {
  description: 'A record-creation page with named field groups and a sticky action bar.',
  whenToUse: 'Create a record with several fields or consequences.',
  whenNotToUse: 'Use a dialog for a quick add or a wizard for ordered steps.',
  rules:
    'Give each field a unique key across all sections. Use fields or a closed object schema with string and boolean properties (optionally referenced by #/defs/<key>). Submit and save draft collect validated values as field-<key>.',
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
    'ki-switch',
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

type Field = z.output<typeof field>;

function schemaFields(definition: z.output<typeof objectSchema>): Field[] | string {
  const properties = Object.entries(definition.properties);
  const required = new Set(definition.required ?? []);
  if (
    properties.length < 1 ||
    properties.length > 6 ||
    [...required].some((name) => !Object.hasOwn(definition.properties, name)) ||
    required.size !== (definition.required?.length ?? 0)
  ) {
    return 'Section schemas need one to six properties and distinct, known required keys';
  }
  const fields: Field[] = [];
  for (const [key, property] of properties) {
    const base = { key, label: property.title ?? key, help: property.description };
    if (property.type === 'boolean') {
      fields.push({ ...base, type: 'switch', value: property.default });
    } else if (property.enum !== undefined) {
      if (property.enumNames !== undefined && property.enumNames.length !== property.enum.length)
        return 'Schema enum names must match the choices';
      fields.push({
        ...base,
        type: property.enum.length <= 3 ? 'radio' : 'select',
        required: required.has(key),
        value: property.default,
        options: property.enum.map((key, index) => ({
          key,
          label: property.enumNames?.[index] ?? key,
        })),
      });
    } else {
      if (property.enumNames !== undefined) return 'Schema enum names require choices';
      fields.push({ ...base, type: 'text', required: required.has(key), value: property.default });
    }
  }
  return fields;
}

export const createRecordBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const sectionKeys = new Set<string>();
  const entries = new Map<string, string>();
  const sections: UiSpecNode[] = [];
  if (Object.keys(data.defs ?? {}).length > 5)
    return 'At most five local section schemas are allowed';
  for (const section of data.sections) {
    if (sectionKeys.has(section.key)) return 'Section keys must be distinct';
    sectionKeys.add(section.key);
    const fields: UiSpecNode[] = [];
    let definitions: Field[];
    if ('fields' in section) {
      definitions = section.fields;
    } else {
      const schema = section.schema;
      const ref = '$ref' in schema ? schema.$ref.slice('#/defs/'.length) : undefined;
      const definition =
        '$ref' in schema
          ? ref !== undefined && data.defs && Object.hasOwn(data.defs, ref)
            ? data.defs[ref]
            : undefined
          : schema;
      if (definition === undefined) return 'Unknown local section schema';
      const expanded = schemaFields(definition);
      if (typeof expanded === 'string') return expanded;
      definitions = expanded;
    }
    for (const entry of definitions) {
      if (entries.has(`field-${entry.key}`)) return 'Field keys must be distinct';
      const props = {
        label: entry.label,
        name: entry.key,
        required: entry.required ?? false,
        ...(entry.type !== 'switch' &&
          entry.value !== undefined && {
            value: entry.type === 'combobox' ? JSON.stringify(entry.value) : entry.value,
          }),
        ...(entry.help !== undefined && { 'help-text': entry.help }),
      };
      let input: UiSpecNode;
      if (entry.type === 'switch') {
        input = node('ki-switch', [entry.label], {
          name: entry.key,
          checked: entry.value ?? false,
          ...(entry.help !== undefined && { 'help-text': entry.help }),
        });
      } else if ('options' in entry) {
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
            ...node(optionTag, [option.label], {
              value: option.key,
              ...('description' in option &&
                option.description !== undefined && { description: option.description }),
            }),
            id: childId(context, 'field-option', entry.key, option.key),
          })),
          {
            ...props,
            ...(entry.type === 'combobox' && {
              multiple: true,
              ...(entry.placeholder !== undefined && { placeholder: entry.placeholder }),
            }),
          },
        );
      } else {
        input = node(entry.type === 'text' ? 'ki-input' : 'ki-textarea', [], props);
      }
      const identified = part(context, `field-${entry.key}`, input);
      entries.set(`field-${entry.key}`, identified.id ?? '');
      fields.push(identified);
    }
    const introduction = node(
      'div',
      [node(context.page ? 'h2' : 'h3', [section.title]), node('p', [section.why])],
      { gap: 'zero' },
    );
    sections.push(
      node('section', [introduction, node('div', fields, { 'data-ki-block-layout': 'fields' })], {
        role: 'group',
        'aria-label': section.title,
        'data-ki-block-layout': 'form-section',
      }),
    );
  }
  const collect = Object.fromEntries(entries);
  const actions: UiSpecNode[] = [
    part(
      context,
      'cancel',
      control(data.cancel.label, data.cancel.action, 'quaternary', { size: 'md' }),
    ),
  ];
  if (data.draft !== undefined) {
    actions.unshift(
      part(context, 'draft-status', node('p', [data.draft.status], { role: 'status' })),
    );
    actions.push(
      part(context, 'save-draft', {
        ...control(data.draft.label, data.draft.action, 'secondary', { size: 'md' }),
        collect: { ...collect },
      }),
    );
  }
  actions.push(
    part(context, 'submit', {
      ...control(data.submit.label, data.submit.action, 'primary', { size: 'md' }),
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
