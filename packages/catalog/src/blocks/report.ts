import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import {
  type BlockMetadata,
  childId,
  defineBlock,
  key,
  node,
  rootId,
  shell,
  text,
} from './definition.js';
import { chartSlot, metric, plot, stat } from './measurements.js';
import { header, part } from './page-parts.js';

const cited = { refs: z.array(key).check(z.minLength(1), z.maxLength(4)) };
const citedText = z.strictObject({ text, ...cited });
const claim = z.union([
  citedText,
  z.strictObject({ segments: z.array(citedText).check(z.minLength(1), z.maxLength(8)) }),
]);
const claimSegments = (item: z.output<typeof claim>) =>
  'segments' in item ? item.segments : [item];
const citedMetric = z.strictObject({ ...metric.shape, ...cited });
const citedChart = z.strictObject({ ...chartSlot.shape, ...cited });
const schema = z.strictObject({
  block: z.literal('report'),
  id: rootId,
  title: text,
  byline: text,
  lead: claim,
  kpis: z.array(citedMetric).check(z.minLength(1), z.maxLength(3)),
  chart: citedChart,
  nextHeading: text,
  next: z.array(claim).check(z.minLength(1), z.maxLength(6)),
  sources: z
    .array(
      z.strictObject({ id: key, title: text, href: z.optional(text), snippet: z.optional(text) }),
    )
    .check(z.minLength(1), z.maxLength(8)),
});

export const reportInfo = {
  description: 'A cited finding, supporting metrics and chart, and recommended next steps.',
  whenToUse: 'Write a data-backed review, incident summary, or research report.',
  whenNotToUse: 'Use dashboard for monitoring or an editor for a shared draft.',
  rules:
    'Cite each claim, metric and chart. Use ordered segments with their own refs for separate claims in the same paragraph or step. Use excerpts in standalone apps or links allowed by the host.',
  tags: [
    'main',
    'section',
    'article',
    'div',
    'p',
    'h2',
    'h3',
    'ol',
    'li',
    'ki-page-header',
    'ki-ai-label',
    'ki-citation',
    'ki-stat',
    'ki-chart',
    'ki-sources',
    'ki-source',
  ],
  icons: [],
  example: {
    version: 1,
    actions: [],
    root: {
      block: 'report',
      id: 'review',
      title: 'Platform health',
      byline: 'Ops agent · 29 November · from 1 source',
      lead: { text: 'Latency fell this week.', refs: ['runs'] },
      kpis: [{ key: 'p95', label: 'p95 latency', value: 455, unit: 'ms', refs: ['runs'] }],
      chart: {
        type: 'line',
        title: 'Latency fell',
        description: 'Weekly p95 in milliseconds.',
        data: {
          rows: [
            { label: 'W1', value: 510 },
            { label: 'W2', value: 455 },
          ],
        },
        refs: ['runs'],
      },
      nextHeading: 'Next steps',
      next: [{ text: 'Investigate the remaining slow run.', refs: ['runs'] }],
      sources: [
        { id: 'runs', title: 'Run history', snippet: 'Weekly p95 fell from 510 to 455 ms.' },
      ],
    },
  },
} satisfies BlockMetadata<typeof schema>;

export const reportBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const ids = new Set(data.sources.map(({ id }) => id));
  const parts = [
    ...claimSegments(data.lead),
    ...data.kpis,
    data.chart,
    ...data.next.flatMap(claimSegments),
  ];
  if (
    ids.size !== data.sources.length ||
    parts.some(
      ({ refs }) => new Set(refs).size !== refs.length || refs.some((ref) => !ids.has(ref)),
    )
  ) {
    return 'Use distinct source ids and cite only sources in this report';
  }
  if (new Set(data.kpis.map(({ key }) => key)).size !== data.kpis.length)
    return 'Metric keys must be distinct';
  const chart = plot(context, 'chart', data.chart, true);
  if (typeof chart === 'string') return chart;

  const sourceId = (id: string) => childId(context, 'source', id);
  const citations = (refs: readonly string[]): UiSpecNode[] =>
    refs.map((id) => node('ki-citation', [], { ref: sourceId(id) }));
  const citationRow = (refs: readonly string[]) =>
    node('div', citations(refs), { 'data-ki-block-layout': 'bar' });
  const withCitations = (item: z.output<typeof claim>) =>
    node(
      'p',
      'segments' in item
        ? item.segments.flatMap((segment) => [segment.text, ...citations(segment.refs)])
        : [item.text, ' ', ...citations(item.refs)],
    );
  return shell(context, data.title, 'report', [
    node(
      'article',
      [
        node('div', [node('ki-ai-label', [], { size: 'sm' }), node('p', [data.byline])], {
          'data-ki-block-layout': 'bar',
        }),
        header(context, data.title),
        withCitations(data.lead),
        node(
          'div',
          data.kpis.map((item) =>
            node('div', [stat(context, item), citationRow(item.refs)], {
              'data-ki-block-layout': 'panel',
            }),
          ),
          { 'data-ki-block-layout': 'metrics' },
        ),
        node('div', [chart, citationRow(data.chart.refs)], { 'data-ki-block-layout': 'panel' }),
        node(context.page ? 'h2' : 'h3', [data.nextHeading]),
        node(
          'ol',
          data.next.map((item) => node('li', [withCitations(item)])),
        ),
        part(
          context,
          'sources',
          node(
            'ki-sources',
            data.sources.map((item) =>
              node('ki-source', [], {
                'source-id': sourceId(item.id),
                ...(item.href !== undefined && { href: item.href }),
                ...(item.snippet !== undefined && { snippet: item.snippet }),
                title: item.title,
              }),
            ),
          ),
        ),
      ],
      { 'aria-label': data.title, 'data-ki-block-layout': 'reading' },
    ),
  ]);
});
