import * as z from 'zod/mini';

import { part } from './page-parts.js';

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

const plan = z.strictObject({
  name: text,
  price: text,
  per: text,
  description: text,
  recommendation: z.optional(text),
  action: actionName,
  actionLabel: text,
});
const schema = z.strictObject({
  block: z.literal('pricing'),
  id: rootId,
  title: text,
  billing: z.enum(['month', 'year']),
  period: z.strictObject({ label: text, month: text, year: text, action: actionName }),
  plans: z
    .array(plan)
    .check(
      z.minLength(1),
      z.maxLength(3),
      z.refine((items) => items.filter((item) => item.recommendation !== undefined).length === 1, {
        error: 'Exactly one plan needs a recommendation',
      }),
    )
    .register(z.globalRegistry, {
      contains: { type: 'object', required: ['recommendation'] },
      maxContains: 1,
      minContains: 1,
    }),
  compare: z.strictObject({
    source: z.literal('plans.features'),
    title: text,
    featureLabel: text,
    includedLabel: text,
    absentLabel: text,
    rows: z
      .array(
        z.strictObject({
          feature: text,
          values: z.array(z.union([text, z.boolean()])).check(z.minLength(1), z.maxLength(3)),
        }),
      )
      .check(z.minLength(1), z.maxLength(16)),
  }),
});

export const pricingInfo = {
  rules:
    'Use one to three distinct plan names and one recommendation. Give one comparison value per plan in authored order. Narrow cards put the recommendation first.',
  description: 'Up to three plan cards, a billing period selector and a feature comparison.',
  whenToUse: 'Help someone choose or change a plan.',
  whenNotToUse: 'Use a payment form for checkout and a tour for feature discovery.',
  tags: [
    'main',
    'section',
    'div',
    'h1',
    'h2',
    'h3',
    'p',
    'strong',
    'ki-button',
    'ki-icon',
    'ki-segment',
    'ki-segmented-control',
    'ki-table',
    'table',
    'caption',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
  ],
  icons: ['check', 'star'],
  example: {
    actions: ['billing.period', 'plan.free', 'plan.pro', 'plan.enterprise'],
    root: {
      billing: 'month',
      block: 'pricing',
      id: 'plans',
      compare: {
        absentLabel: 'Not included',
        featureLabel: 'Feature',
        includedLabel: 'Included',
        rows: [
          { feature: 'Apps', values: ['3', 'Unlimited', 'Unlimited'] },
          { feature: 'MCP server access', values: [false, true, true] },
          { feature: 'Single sign-on', values: [false, false, true] },
        ],
        source: 'plans.features',
        title: 'Compare plans',
      },
      period: { action: 'billing.period', label: 'Billing', month: 'Monthly', year: 'Yearly' },
      plans: [
        {
          action: 'plan.free',
          actionLabel: 'Start free',
          description: 'Try agents on one app.',
          name: 'Free',
          per: 'forever',
          price: '€0',
        },
        {
          action: 'plan.pro',
          actionLabel: 'Start a trial',
          description: 'For teams that ship apps every week.',
          name: 'Pro',
          per: 'per member a month',
          price: '€24',
          recommendation: 'Most teams pick this',
        },
        {
          action: 'plan.enterprise',
          actionLabel: 'Talk to us',
          description: 'SSO, audit logs and a named contact.',
          name: 'Enterprise',
          per: 'billed yearly',
          price: 'Custom',
        },
      ],
      title: 'Plans',
    },
    version: 1,
  },
} satisfies BlockMetadata<typeof schema>;

export const pricingBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  if (new Set(data.plans.map((item) => item.name)).size !== data.plans.length) {
    return 'Give distinct plan names';
  }
  if (data.compare.rows.some(({ values }) => values.length !== data.plans.length)) {
    return 'Give one comparison value per plan';
  }
  const order = data.plans.map((plan, index) => ({ index, plan }));
  // Both card sequences use native reading and focus order. CSS exposes only
  // the sequence for the available width, including in engines without CSS reading-flow.
  const narrowOrder = [...order].sort(
    (a, b) =>
      Number(b.plan.recommendation !== undefined) - Number(a.plan.recommendation !== undefined),
  );
  const periods = {
    ...node(
      'ki-segmented-control',
      [
        part(context, 'billing-month', node('ki-segment', [data.period.month], { value: 'month' })),
        part(context, 'billing-year', node('ki-segment', [data.period.year], { value: 'year' })),
      ],
      { label: data.period.label, size: 'sm', value: data.billing },
    ),
    action: data.period.action,
  };
  const planCards = (items: typeof order, view: string) =>
    items.map(({ plan: item, index }) =>
      node(
        'section',
        [
          ...(item.recommendation === undefined
            ? []
            : [
                node(
                  'div',
                  [node('ki-icon', [], { name: 'star', size: 'sm' }), item.recommendation],
                  { align: 'center', direction: 'row', gap: 'xs' },
                ),
              ]),
          node(context.page ? 'h2' : 'h3', [item.name]),
          node('p', [node('strong', [item.price]), ` ${item.per}`]),
          node('p', [item.description]),
          part(
            context,
            `plan-${view}-${String(index)}`,
            control(
              item.actionLabel,
              item.action,
              item.recommendation === undefined ? 'secondary' : 'primary',
              { size: 'md' },
            ),
          ),
        ],
        {
          'aria-label': item.name,
          'data-ki-block-layout': item.recommendation === undefined ? 'plan' : 'plan-recommended',
        },
      ),
    );
  const { compare } = data;
  const header = [compare.featureLabel, ...order.map(({ plan: item }) => item.name)].map((title) =>
    node('th', [title], { scope: 'col' }),
  );
  const body = compare.rows.map(({ feature, values }) =>
    node('tr', [
      node('th', [feature], { scope: 'row' }),
      ...order
        .map(({ index }) => values[index] ?? false)
        .map((value) =>
          node(
            'td',
            typeof value === 'string'
              ? [value]
              : value
                ? [node('ki-icon', [], { label: compare.includedLabel, name: 'check' })]
                : [
                    '—',
                    node('div', [compare.absentLabel], {
                      'data-ki-block-layout': 'visually-hidden',
                    }),
                  ],
          ),
        ),
    ]),
  );
  return shell(context, data.title, 'pricing', [
    node('div', [pageTitle(context.page, data.title), periods], {
      'data-ki-block-layout': 'pricing-header',
    }),
    node('div', planCards(order, 'wide'), { 'data-ki-block-layout': 'plan-grid' }),
    node(
      'div',
      [node('div', planCards(narrowOrder, 'narrow'), { 'data-ki-block-layout': 'plan-grid' })],
      { 'data-ki-block-layout': 'compact-only' },
    ),
    node('ki-table', [
      node('table', [
        node('caption', [compare.title]),
        node('thead', [node('tr', header)]),
        node('tbody', body),
      ]),
    ]),
  ]);
});
