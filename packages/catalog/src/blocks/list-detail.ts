import * as z from 'zod/mini';

import {
  actionName,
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
import { header, intent, part, reference, unknownSource } from './page-parts.js';
import { column, projectRecords, recordId, records } from './records.js';

const tone = z.enum(['danger', 'info', 'neutral', 'success', 'warning']);
const tones = z.record(text, tone).check(z.refine((values) => Object.keys(values).length <= 16));

const schema = z.strictObject({
  block: z.literal('list-detail'),
  id: rootId,
  title: text,
  resizeLabel: text,
  position: z.optional(z.number().check(z.minimum(30), z.maximum(60))),
  view: z.enum(['list', 'detail']),
  current: z.optional(recordId),
  list: z.strictObject({
    label: text,
    open: actionName,
    empty: text,
    data: records(16),
    columns: z.array(reference).check(z.minLength(1), z.maxLength(10)),
    title: reference,
    meta: z.array(reference).check(z.maxLength(3)),
    badge: z.optional(reference),
    badgeTones: z.optional(tones),
  }),
  filter: z.strictObject({
    ...intent.shape,
    searchLabel: text,
    search: z.optional(text),
    options: z.optional(
      z.strictObject({
        key,
        label: text,
        value: z.optional(z.union([key, z.array(key).check(z.maxLength(8))])),
        multiple: z.optional(z.boolean()),
        presentation: z.optional(z.enum(['menu', 'chips'])),
        choices: z
          .array(z.strictObject({ value: key, label: text }))
          .check(z.minLength(1), z.maxLength(8)),
      }),
    ),
  }),
  create: z.optional(z.strictObject({ ...intent.shape, icon: z.optional(z.literal('plus')) })),
  back: intent,
  detail: z.strictObject({
    label: text,
    idField: z.optional(reference),
    fields: z
      .array(
        z.strictObject({
          ...column.shape,
          presentation: z.optional(z.enum(['badge', 'avatar'])),
        }),
      )
      .check(z.minLength(1), z.maxLength(8)),
    tabs: z
      .array(z.strictObject({ key, label: text, body: z.optional(reference) }))
      .check(z.minLength(1), z.maxLength(4)),
    actions: z.optional(z.array(intent).check(z.maxLength(3))),
    overflow: z.optional(
      z.strictObject({ label: text, items: z.array(intent).check(z.minLength(1), z.maxLength(8)) }),
    ),
  }),
});

export const listDetailInfo = {
  description:
    'A searchable record list with a resizable detail pane and keyboard-friendly navigation.',
  whenToUse: 'Read and act on one record at a time without losing the list.',
  whenNotToUse: 'Use data table for side-by-side comparison or create-record for a long form.',
  rules:
    'Give unique row ids and cells in column order. Route open/back through the host, updating current and view. Bind filters to host filtering. Use chips for quick choices; set multiple with an array of selected values. Badge tones map displayed values. Overflow items dispatch declared record actions.',
  tags: [
    'main',
    'section',
    'div',
    'nav',
    'p',
    'h2',
    'h3',
    'ki-page-header',
    'ki-button',
    'ki-icon-button',
    'ki-icon',
    'ki-menu',
    'ki-menu-item',
    'ki-avatar',
    'ki-badge',
    'ki-split-panel',
    'ki-filter-bar',
    'ki-tabs',
    'ki-tab',
    'ki-tab-panel',
    'ki-description-list',
    'ki-description',
  ],
  icons: ['plus', 'ellipsis-vertical'],
  example: {
    version: 1,
    actions: ['open', 'back', 'filter', 'create', 'assign', 'resolve'],
    root: {
      block: 'list-detail',
      id: 'tickets',
      title: 'Tickets',
      resizeLabel: 'Resize ticket list',
      view: 'detail',
      current: 't1',
      list: {
        label: 'Tickets',
        open: 'open',
        empty: 'No matching tickets',
        title: 'title',
        meta: ['id'],
        badge: 'status',
        badgeTones: { Open: 'info', Urgent: 'danger', Waiting: 'warning', Done: 'success' },
        columns: ['id', 'title', 'status'],
        data: { rows: [{ id: 't1', cells: ['T1', 'Search index is stale', 'Open'] }] },
      },
      filter: {
        label: 'Ticket filters',
        searchLabel: 'Search tickets',
        action: 'filter',
        options: {
          key: 'status',
          label: 'Status',
          presentation: 'chips',
          multiple: true,
          value: ['open'],
          choices: [
            { value: 'open', label: 'Open' },
            { value: 'mine', label: 'Assigned to me' },
          ],
        },
      },
      create: { label: 'New ticket', action: 'create', icon: 'plus' },
      back: { label: 'Back to tickets', action: 'back' },
      detail: {
        label: 'Ticket details',
        idField: 'id',
        actions: [{ label: 'Assign to me', action: 'assign' }],
        overflow: { label: 'More actions', items: [{ label: 'Resolve', action: 'resolve' }] },
        fields: [{ key: 'status', label: 'Status' }],
        tabs: [{ key: 'details', label: 'Details' }],
      },
    },
  },
} satisfies BlockMetadata<typeof schema>;

export const listDetailBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const columns = new Set(data.list.columns);
  const fields = [
    data.list.title,
    ...data.list.meta,
    data.list.badge,
    data.detail.idField,
    ...data.detail.fields.map(({ key }) => key),
    ...data.detail.tabs.map(({ body }) => body),
  ];
  if (fields.some((field) => field !== undefined && !columns.has(field)))
    return 'Name only declared columns';
  if (new Set(data.detail.tabs.map(({ key }) => key)).size !== data.detail.tabs.length) {
    return 'Tab keys must be distinct';
  }
  const rows = projectRecords(context, data.list.data, data.list.columns, 16);
  if (rows === undefined) {
    return 'source' in data.list.data
      ? unknownSource(data.list.data.source)
      : 'List rows must match the columns and have distinct ids';
  }
  const selected = rows.find((row) => row.id === data.current);
  if ((data.current !== undefined || data.view === 'detail') && selected === undefined)
    return 'Select an existing record';
  const display = (row: (typeof rows)[number], key: string) => String(row.cells.get(key) ?? '');
  const badgeNode = (value: string) => {
    const tones = data.list.badgeTones;
    const tone = tones !== undefined && Object.hasOwn(tones, value) ? tones[value] : undefined;
    return node('ki-badge', [value], { size: 'sm', ...(tone !== undefined && { tone }) });
  };
  const list = node(
    'nav',
    rows.length === 0
      ? [node('p', [data.list.empty])]
      : rows.map((row) => {
          const title = display(row, data.list.title);
          const key = row.id;
          const address = key.replace(/[_A-Z]/gu, (char) => `_${char.toLowerCase()}`);
          const metadata = data.list.meta
            .map((field) => display(row, field))
            .filter(Boolean)
            .join(' · ');
          const badge = data.list.badge === undefined ? '' : display(row, data.list.badge);
          return node(
            'div',
            [
              part(context, `record-${address}`, {
                ...control(title || key, data.list.open, 'quaternary', {
                  value: key,
                  ...(key === data.current && { current: true }),
                }),
                slots: {
                  '': [
                    node(
                      'div',
                      [
                        node(
                          'div',
                          [node('p', [title || key]), ...(metadata ? [node('p', [metadata])] : [])],
                          { gap: 'zero' },
                        ),
                        ...(badge ? [badgeNode(badge)] : []),
                      ],
                      { direction: 'row', align: 'center', justify: 'space-between' },
                    ),
                  ],
                },
              }),
            ],
            { 'data-ki-block-layout': 'record-row' },
          );
        }),
    { 'aria-label': data.list.label, 'data-ki-block-layout': 'pane' },
  );
  const result = [];
  if (selected !== undefined) {
    const details = node(
      'ki-description-list',
      data.detail.fields.map(({ key, label, presentation }) => {
        const value = display(selected, key);
        const content =
          value === ''
            ? []
            : presentation === 'badge'
              ? [badgeNode(value)]
              : presentation === 'avatar'
                ? [
                    node('ki-avatar', [], {
                      size: 'xs',
                      initials: value
                        .trim()
                        .split(/\s+/u)
                        .slice(0, 2)
                        .map((word) => Array.from(word)[0] ?? '')
                        .join('')
                        .toUpperCase(),
                    }),
                    value,
                  ]
                : [value];
        return node('ki-description', content, { name: label });
      }),
      { label: data.detail.label, density: 'compact' },
    );
    const first = data.detail.tabs[0];
    const tabs = data.detail.tabs.map(({ key, label }) => node('ki-tab', [label], { value: key }));
    const panels = data.detail.tabs.map(({ key, body }, index) => {
      const value = body === undefined ? '' : display(selected, body);
      return node(
        'ki-tab-panel',
        [...(index === 0 ? [details] : []), ...(value ? [node('p', [value])] : [])],
        { value: key },
      );
    });
    result.push(
      node('div', [control(data.back.label, data.back.action, 'quaternary')], {
        'data-ki-block-layout': 'record-back',
      }),
      node(
        'div',
        [
          node('p', [
            data.detail.idField === undefined
              ? selected.id
              : display(selected, data.detail.idField) || selected.id,
          ]),
          ...(data.detail.actions ?? []).map(({ label, action }, index) =>
            control(label, action, index === 0 ? 'secondary' : 'quaternary', {
              value: selected.id,
            }),
          ),
          ...(data.detail.overflow === undefined
            ? []
            : [
                part(
                  context,
                  'overflow-trigger',
                  node('ki-icon-button', [node('ki-icon', [], { name: 'ellipsis-vertical' })], {
                    label: data.detail.overflow.label,
                    size: 'sm',
                    variant: 'quaternary',
                  }),
                ),
                node(
                  'ki-menu',
                  data.detail.overflow.items.map(({ label, action }) => ({
                    ...node('ki-menu-item', [label], { value: selected.id }),
                    action: { 'ki-activate': action },
                  })),
                  { anchor: childId(context, 'overflow-trigger'), placement: 'bottom-end' },
                ),
              ]),
        ],
        { 'data-ki-block-layout': 'bar' },
      ),
      node(context.page ? 'h2' : 'h3', [display(selected, data.list.title) || selected.id]),
      node('ki-tabs', [...tabs, ...panels], {
        value: first?.key ?? '',
        label: data.detail.label,
        size: 'sm',
      }),
    );
  }
  const { options } = data.filter;
  const filters =
    options === undefined
      ? undefined
      : [
          {
            key: options.key,
            label: options.label,
            options: options.choices,
            ...(options.multiple && { multiple: true }),
          },
        ];
  const values = Array.isArray(options?.value)
    ? options.value
    : options?.value === undefined
      ? []
      : [options.value];
  if (
    options !== undefined &&
    (['search', 'timeRange'].includes(options.key) ||
      new Set(options.choices.map(({ value }) => value)).size !== options.choices.length ||
      (options.value !== undefined &&
        Array.isArray(options.value) !== (options.multiple === true)) ||
      new Set(values).size !== values.length ||
      values.some((selected) => !options.choices.some(({ value }) => value === selected)))
  ) {
    return 'Give distinct filter choices and a valid initial filter';
  }
  const toolbar = part(context, 'filters', {
    component: 'ki-filter-bar',
    props: {
      label: data.filter.label,
      results: rows.length,
      ...(options?.presentation === 'chips' && { quick: true }),
      'search-label': data.filter.searchLabel,
      ...(filters !== undefined && { filters: JSON.stringify(filters) }),
      value: JSON.stringify({
        search: data.filter.search ?? '',
        ...(options?.value !== undefined && { [options.key]: options.value }),
      }),
    },
    action: { 'ki-filter-change': data.filter.action },
    ...(data.create && {
      slots: {
        actions: [
          {
            ...control(data.create.label, data.create.action, 'primary'),
            slots: {
              '': [data.create.label],
              ...(data.create.icon && { start: [node('ki-icon', [], { name: data.create.icon })] }),
            },
          },
        ],
      },
    }),
  });
  return shell(
    context,
    data.title,
    data.view === 'detail' ? 'list-detail-record' : 'list-detail-list',
    [
      node('div', [header(context, data.title)], { 'data-ki-block-layout': 'visually-hidden' }),
      toolbar,
      part(context, 'split', {
        component: 'ki-split-panel',
        props: {
          position: data.position ?? 40,
          min: 30,
          max: 60,
          'handle-label': data.resizeLabel,
        },
        slots: {
          start: [part(context, 'records', list)],
          end: [
            part(
              context,
              'detail',
              node('section', result, {
                'aria-label': data.detail.label,
                'data-ki-block-layout': 'record-detail',
              }),
            ),
          ],
        },
      }),
    ],
  );
});
