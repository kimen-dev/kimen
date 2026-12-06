// @spec:180-ki-chart
import { catalogData, validateUiSpec } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { describeComponent, descriptionText } from '../src/catalog-answers.js';
import { connect } from './harness.js';

it('describes chart inputs and exposes catalog validation for both elements', () => {
  const chart = describeComponent(catalogData, 'ki-chart', true);
  const sparkline = describeComponent(catalogData, 'ki-sparkline', true);
  expect(chart?.props['x']?.structured).toBe('chart-channel');
  expect(sparkline?.props['values']?.structured).toBe('sparkline-values');
  if (!chart) throw new Error('Chart description missing');
  expect(descriptionText(catalogData, chart, true)).toContain('chart-data');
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

it('renders the new charts in a plain MCP host with their values and colors', async () => {
  const server = await connect();
  try {
    const x = { field: 'day', type: 'ordinal' };
    const y = { field: 'team', type: 'nominal' };
    const measure = { field: 'runs', type: 'quantitative' };
    const data = {
      rows: [
        { day: 'Mon', team: 'API', state: 'up', runs: 18 },
        { day: 'Tue', team: 'Search', state: 'down', runs: 22 },
      ],
    };
    for (const [type, props, witness] of [
      ['heatmap', { x, y, color: measure }, /fill="#8e2a01"/u],
      ['bar-list', { x: y, y: measure }, />Search<\/text>/u],
      [
        'tracker',
        {
          x,
          y,
          color: { field: 'state' },
          statuses: {
            up: { tone: 'success', label: 'Operational' },
            down: { tone: 'success', label: 'Outage' },
          },
        },
        /class="cell-status"[^>]*>1<\/text>[\s\S]*class="cell-status"[^>]*>2<\/text>[\s\S]*>Outage<\/text>/u,
      ],
    ] as const) {
      const result = await server.client.callTool({
        name: 'kimen_render_spec',
        arguments: {
          spec: {
            version: 1,
            root: {
              component: 'ki-chart',
              props: { type, heading: 'Activity', description: 'Search led.', data, ...props },
            },
          },
        },
      });
      expect(result.isError, JSON.stringify(result.content)).not.toBe(true);
      const blocks = result.content as { type: string; data?: string }[];
      const image = blocks.find(({ type }) => type === 'image');
      expect(Buffer.from(image?.data ?? '', 'base64').toString()).toMatch(witness);
    }
  } finally {
    await server.close();
  }
});

it('renders inline Sankey nodes and flows as a static chart image', async () => {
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
              type: 'sankey',
              heading: 'Request outcomes',
              description: 'Every request was resolved.',
              nodes: [
                { id: 'a', label: 'Intake', column: 0 },
                { id: 'b', label: 'Resolved', column: 1 },
              ],
              links: [{ source: 'a', target: 'b', value: 100 }],
            },
          },
        },
      },
    });
    expect(result.isError, JSON.stringify(result.content)).not.toBe(true);
    const blocks = result.content as { type: string; mimeType?: string; data?: string }[];
    const svg = Buffer.from(
      blocks.find(({ type }) => type === 'image')?.data ?? '',
      'base64',
    ).toString();
    expect(svg).toContain('class="flow"');
    expect(svg).toContain('Intake 100');
    expect(svg).toContain('Resolved 100');
    expect(svg).not.toMatch(/NaN|Infinity|<script/);
  } finally {
    await server.close();
  }
});

it('renders inline radar spokes in axes order for a plain MCP client', async () => {
  const server = await connect();
  const axes = ['Quality', 'Coverage', 'Cost', 'Speed', 'Reliability'];
  try {
    const result = await server.client.callTool({
      name: 'kimen_render_spec',
      arguments: {
        spec: {
          version: 1,
          root: {
            component: 'ki-chart',
            props: {
              type: 'radar',
              heading: 'Model evaluation',
              description: 'Model B leads on every score.',
              axes,
              data: {
                rows: [...axes].reverse().flatMap((score) => [
                  { score, model: 'A', value: 40 },
                  { score, model: 'B', value: 70 },
                ]),
              },
              x: { field: 'score', type: 'ordinal' },
              y: { field: 'value', type: 'quantitative' },
              color: { field: 'model' },
            },
          },
        },
      },
    });
    expect(result.isError, JSON.stringify(result.content)).not.toBe(true);
    const blocks = result.content as { type: string; data?: string }[];
    const svg = Buffer.from(
      blocks.find(({ type }) => type === 'image')?.data ?? '',
      'base64',
    ).toString();
    const labels = [...svg.matchAll(/<text[^>]+>([^<]+)<\/text>/g)].map(([, text]) => text);
    expect(labels.filter((label) => axes.includes(label ?? ''))).toEqual(axes);
  } finally {
    await server.close();
  }
});

it('S17 wraps a long ranked label in its own column and pushes down the next row', async () => {
  const server = await connect();
  const first = 'Search across the documentation and examples';
  const rest = 'for all the tools available to agents in the workspace';
  try {
    const result = await server.client.callTool({
      name: 'kimen_render_spec',
      arguments: {
        spec: {
          version: 1,
          root: {
            component: 'ki-chart',
            props: {
              type: 'bar-list',
              heading: 'Activity',
              description: 'Search led.',
              data: {
                rows: [
                  { tool: 'Support', runs: 9320 },
                  { tool: first + ' ' + rest, runs: 12840 },
                ],
              },
              x: { field: 'tool', type: 'nominal' },
              y: { field: 'runs', type: 'quantitative' },
            },
          },
        },
      },
    });
    expect(result.isError, JSON.stringify(result.content)).not.toBe(true);
    const blocks = result.content as { type: string; data?: string }[];
    const svg = Buffer.from(
      blocks.find(({ type }) => type === 'image')?.data ?? '',
      'base64',
    ).toString();
    const lines = [...svg.matchAll(/<text x="(8|632)" y="(\d+)"[^>]*>([^<]+)<\/text>/gu)];
    const labels = lines.filter(([, x]) => x === '8');
    const values = lines.filter(([, x]) => x === '632');
    expect(labels.slice(0, -1).length).toBeGreaterThan(1);
    expect(
      labels
        .slice(0, -1)
        .map((line) => line[3])
        .join(' '),
    ).toBe(first + ' ' + rest);
    expect(labels.at(-1)?.[3]).toBe('Support');
    expect(values.map((line) => line[3])).toEqual(['12,840', '9,320']);
    expect(Number(labels.at(-1)?.[2])).toBeGreaterThan(Number(labels.at(-2)?.[2]));
    expect(Number(values[1]?.[2])).toBe(Number(labels.at(-1)?.[2]));
  } finally {
    await server.close();
  }
});
