// @spec:301-catalog-host-options
import {
  type Catalog,
  catalogData,
  chartPlotContracts,
  chartPlotProfile,
  type ChartPropShape,
} from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { expect, it } from 'vitest';
import { uiSpecCompactJsonSchema, uiSpecComponentJsonSchema } from '../src/compact.js';
import { catalogPrompt, type Derivation, uiSpecJsonSchema } from '../src/index.js';

const options = { components: ['ki-card', 'ki-chart'] };
const bar = {
  data: { rows: [{ category: 'A', value: 12 }] },
  description: 'One day of activity.',
  heading: 'Activity',
  type: 'bar',
  x: { field: 'category', type: 'ordinal' },
  y: { field: 'value', type: 'quantitative' },
};

function artifact<T>(result: Derivation<T>): T {
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.artifact;
}

function filtered(...removed: string[]): Catalog {
  const { components, ...version } = catalogData;
  const chart = components['ki-chart'];
  return {
    ...version,
    components: {
      'ki-card': components['ki-card'],
      'ki-chart': {
        ...chart,
        props: Object.fromEntries(
          Object.entries(chart.props).filter(([name]) => !removed.includes(name)),
        ),
      },
    },
  };
}

function example(shape: ChartPropShape): unknown {
  if ('anyOf' in shape) return example(shape.anyOf[0]);
  switch (shape.type) {
    case 'string':
      return shape.enum?.[0] ?? 'category';
    case 'number':
    case 'integer':
      return shape.minimum ?? (shape.exclusiveMinimum ?? 0) + 1;
    case 'boolean':
      return true;
    case 'null':
      return null;
    case 'array':
      return Array.from({ length: shape.minItems ?? 1 }, () => example(shape.items));
    case 'object': {
      const fields = Object.fromEntries(
        shape.required.map((name) => [name, example(shape.properties[name])]),
      );
      return shape.minProperties && shape.additionalProperties
        ? { example: example(shape.additionalProperties) }
        : fields;
    }
  }
}

function document(root: unknown) {
  return { version: 1, root };
}

function nested(child: unknown) {
  return document({ component: 'ki-card', slots: { '': [child] } });
}

it.each(['x', 'y', 'type', 'data'])(
  'S4 rejects a bar that supplies a removed %s at the root and in a slot',
  (removed) => {
    const catalog = filtered(removed);
    const full = new Ajv2020({ strict: false }).compile(
      artifact(uiSpecJsonSchema(catalog, options)),
    );
    const chart = { component: 'ki-chart', props: bar };
    expect(full(document(chart))).toBe(false);
    expect(full(nested(chart))).toBe(false);
  },
);

it.each(['draft-2020-12', 'openai-strict'] as const)(
  'S4 omits an unusable chart from the %s schema and prompt',
  (target) => {
    const catalog = filtered('type');
    for (const result of [
      uiSpecJsonSchema(catalog, { ...options, target }),
      uiSpecCompactJsonSchema(catalog, options),
    ]) {
      expect(JSON.stringify(artifact(result))).not.toContain('ki-chart');
    }
    expect(artifact(catalogPrompt(catalog, options))).not.toContain('### <ki-chart>');
    expect(uiSpecComponentJsonSchema(catalog, 'ki-chart', options).ok).toBe(false);
  },
);

it.each(['', ...Object.keys(catalogData.components['ki-chart'].props)])(
  'S4 full and on-demand contracts agree across every plot after removing %s',
  (removed) => {
    const catalog = filtered(removed);
    const full = new Ajv2020({ strict: false }).compile(
      artifact(uiSpecJsonSchema(catalog, options)),
    );
    const compact = new Ajv2020({ strict: false }).compile(
      artifact(uiSpecCompactJsonSchema(catalog, options)),
    );
    const contract = uiSpecComponentJsonSchema(catalog, 'ki-chart', options);
    const detail = contract.ok
      ? new Ajv2020({ strict: false }).compile(contract.artifact)
      : undefined;
    for (const [type, plot] of chartPlotContracts()) {
      const valid = {
        heading: bar.heading,
        description: bar.description,
        type,
        ...Object.fromEntries(
          Object.entries(plot.required).map(([name, profile]) => [
            name,
            example(chartPlotProfile(profile)),
          ]),
        ),
      };
      if (removed === '')
        expect(full(document({ component: 'ki-chart', props: valid })), type).toBe(true);
      const withOptional = {
        ...valid,
        ...Object.fromEntries(
          Object.entries(plot.optional).map(([name, profile]) => [
            name,
            example(chartPlotProfile(profile)),
          ]),
        ),
      };
      for (const props of [
        withOptional,
        Object.fromEntries(Object.entries(withOptional).filter(([name]) => name !== removed)),
        { ...valid, [removed]: 123 },
      ]) {
        const chart = { component: 'ki-chart', props };
        const root = document(chart);
        const child = nested(chart);
        expect(full(root), type).toBe(compact(root) && (detail?.(root) ?? false));
        expect(full(child), type).toBe(compact(child) && (detail?.(root) ?? false));
      }
    }
  },
);
