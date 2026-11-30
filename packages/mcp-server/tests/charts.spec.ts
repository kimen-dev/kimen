// @spec:180-ki-chart
import { validateUiSpec } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { describeComponent, descriptionText } from '../src/catalog-answers.js';
import { connect } from './harness.js';

it('describes chart inputs and exposes catalog validation for both elements', () => {
  const chart = describeComponent('ki-chart');
  const sparkline = describeComponent('ki-sparkline');
  expect(chart?.props['x']?.structured).toBe('chart-channel');
  expect(sparkline?.props['values']?.structured).toBe('sparkline-values');
  if (!chart) throw new Error('Chart description missing');
  expect(descriptionText(chart)).toContain('chart-data');
  expect(
    validateUiSpec({
      version: 1,
      root: {
        component: 'ki-sparkline',
        props: {
          heading: 'Weekly runs',
          description: 'Runs rose.',
          values: [1, 3, 5],
        },
      },
    }).ok,
  ).toBe(true);
  expect(
    validateUiSpec({
      version: 1,
      root: { component: 'ki-sparkline', props: { heading: 'Weekly runs', values: [1, 3, 5] } },
    }).ok,
  ).toBe(false);
});

it('S14 returns a static chart image for a plain MCP client', async () => {
  const server = await connect();
  try {
    const result = await server.client.callTool({
      name: 'kimen_render_spec',
      arguments: {
        spec: {
          version: 1,
          root: {
            component: 'ki-chart',
            props: {
              type: 'donut',
              heading: 'Runs <this week> & "last week"',
              description: 'Both teams ran equally often.',
              'center-label': 'This week',
              data: {
                rows: [
                  { team: 'A & B', runs: 1e308 },
                  { team: 'C', runs: 1e308 },
                ],
              },
              x: { field: 'team', type: 'nominal' },
              y: { field: 'runs', type: 'quantitative' },
            },
          },
        },
      },
    });
    expect(result.isError, JSON.stringify(result.content)).not.toBe(true);
    const blocks = result.content as { type: string; mimeType?: string; data?: string }[];
    const image = blocks.find((block) => block.type === 'image');
    expect(image?.mimeType).toBe('image/svg+xml');
    const svg = Buffer.from(image?.data ?? '', 'base64').toString();
    expect(svg).toContain('<title>Runs &lt;this week&gt; &amp; &quot;last week&quot;</title>');
    expect(svg).toContain('A &amp; B');
    expect(svg).toContain('This week');
    expect(svg.match(/class="slice[^"]*"[^>]+d="M/g)).toHaveLength(2);
    expect(svg).not.toMatch(/NaN|Infinity|<script/);
  } finally {
    await server.close();
  }
});
