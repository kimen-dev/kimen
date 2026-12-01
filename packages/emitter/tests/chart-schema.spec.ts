import { catalogData, validateUiSpec } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { normalizeEmission, uiSpecJsonSchema } from '../src/index.js';

it('keeps strict chart channels closed and transports inline records as JSON', () => {
  const result = uiSpecJsonSchema(catalogData, {
    components: ['ki-chart'],
    target: 'openai-strict',
  });
  expect(result.ok).toBe(true);
  expect(JSON.stringify(result)).toContain('JSON-encoded object with inline rows');
  const emission = normalizeEmission({
    version: 1,
    root: {
      component: 'ki-chart',
      props: {
        type: 'bar',
        heading: 'Runs',
        description: 'Thursday led.',
        data: '{"rows":[{"day":"Thu","value":12}]}',
        x: { field: 'day', type: 'ordinal', title: null, aggregate: null, zero: null },
        y: {
          field: 'value',
          type: 'quantitative',
          title: null,
          aggregate: null,
          zero: null,
          format: { style: 'decimal', unit: null },
        },
      },
    },
  });
  expect(validateUiSpec(emission).ok).toBe(true);
});

it.each(['draft-2020-12', 'openai-strict'] as const)(
  'emits a closed props branch per plot in %s',
  (target) => {
    const result = uiSpecJsonSchema(catalogData, { components: ['ki-chart'], target });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const defs = result.artifact['$defs'] as Record<
      string,
      { properties: Record<string, unknown> }
    >;
    const chart = defs['ki-chart']?.properties['props'] as {
      anyOf?: { properties: Record<string, unknown>; required: string[] }[];
    };
    const branch = (type: string) =>
      chart.anyOf?.find(({ properties }) =>
        JSON.stringify(properties['type']).includes(`"${type}"`),
      );
    expect(branch('scatter')?.required).toEqual(expect.arrayContaining(['type', 'x', 'y', 'data']));
    expect(JSON.stringify(branch('scatter')?.properties['x'])).toContain('"quantitative"');
    expect(JSON.stringify(branch('scatter')?.properties['x'])).not.toContain('"ordinal"');
    expect(branch('scatter')?.properties).toHaveProperty('size');
    expect(branch('line')?.properties).not.toHaveProperty('size');
    expect(branch('donut')?.properties).toHaveProperty('center-label');
    expect(branch('donut')?.properties).not.toHaveProperty('color');
    expect(branch('histogram')?.required).toEqual(expect.arrayContaining(['type', 'data', 'x']));
    expect(branch('histogram')?.properties).not.toHaveProperty('y');
    expect(branch('combo')?.required).toContain('line');
    expect(JSON.stringify(branch('combo')?.properties['line'])).not.toContain('"unit"');
    expect(branch('radar')?.required).toEqual(expect.arrayContaining(['color', 'axes']));
    expect(branch('bar')?.properties).not.toHaveProperty('axes');
    expect(branch('sankey')?.required).toEqual(expect.arrayContaining(['type', 'nodes', 'links']));
    expect(branch('sankey')?.properties).not.toHaveProperty('data');
  },
);

it.each(['draft-2020-12', 'openai-strict'] as const)(
  'publishes the measurement and status profiles as closed schemas in %s',
  (target) => {
    const result = uiSpecJsonSchema(catalogData, { components: ['ki-chart', 'ki-meter'], target });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const defs = result.artifact['$defs'] as Record<
      string,
      { properties: Record<string, unknown> }
    >;
    const meter = JSON.stringify(defs['ki-meter']);
    expect(meter).toContain('"enum":["bar","bullet","gauge"]');
    expect(meter).toContain('"enum":["success","warning","danger"]');
    const chart = JSON.stringify(defs['ki-chart']);
    const branches = (
      defs['ki-chart']?.properties['props'] as {
        anyOf: { properties: Record<string, unknown> }[];
      }
    ).anyOf;
    const branch = (type: string) =>
      branches.find(({ properties }) => JSON.stringify(properties['type']).includes(`"${type}"`))
        ?.properties;
    expect(branch('heatmap')).toHaveProperty('dense-label');
    expect(branch('tracker')).toHaveProperty('dense-label');
    expect(branch('bar')).not.toHaveProperty('dense-label');
    expect(branch('tracker')?.['statuses']).toMatchObject(
      target === 'openai-strict'
        ? { type: 'string' }
        : {
            type: 'object',
            additionalProperties: {
              additionalProperties: false,
              required: ['label', 'tone'],
              properties: { tone: { enum: ['success', 'warning', 'danger', 'none'] } },
            },
          },
    );
    expect(chart).toContain('"const":"heatmap"');
    expect(chart).toContain('"const":"bar-list"');
    expect(chart).toContain('"const":"tracker"');
  },
);
