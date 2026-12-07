// @spec:301-catalog-host-options
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import {
  type Catalog,
  catalogData,
  chartPlotContracts,
  chartPlotProfile,
  type ChartPropShape,
  type ChartPlotProfile,
  renderUiSpec,
  validateUiSpec,
} from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { expect, it } from 'vitest';
import {
  uiSpecCompactJsonSchema,
  uiSpecComponentJsonSchema,
  uiSpecJsonSchema,
} from '../src/compact.js';
import type { Derivation } from '../src/index.js';
import { catalogPrompt } from '../src/prop-aware-prompt.js';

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
    restricted: true,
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

function withoutPlots(...removed: string[]): Catalog {
  return narrowPlots(filtered(), removed);
}

function narrowPlots(catalog: Catalog, removed: readonly string[]): Catalog {
  const chart = catalog.components['ki-chart'];
  const type = chart?.props['type'];
  if (!chart || !type) return catalog;
  return {
    ...catalog,
    components: {
      ...catalog.components,
      'ki-chart': {
        ...chart,
        props: {
          ...chart.props,
          type: {
            ...type,
            values: type.values?.filter((name) => !removed.includes(name)),
          },
        },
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

it('S4 advertises only the plots that can be emitted without x', () => {
  const prompt = artifact(
    catalogPrompt(filtered('x'), { ...options, guidance: 'available-props' }),
  );
  expect(prompt).toContain('- `type` (enum: "sankey", required)');
});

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

const quantity = { field: 'amount', type: 'quantitative' };
const category = { field: 'segment', type: 'ordinal' };
const axes = ['Speed', 'Cost', 'Quality', 'Safety', 'Reach'];
const rows = [
  { segment: 'Retail', amount: 3, day: '2026-10-10', group: 'North', status: 'ok', other: 4 },
  { segment: 'Public', amount: 7, day: '2026-10-11', group: 'South', status: 'ok', other: 2 },
];

function usableValue(name: string, profile: ChartPlotProfile): unknown {
  const values: Partial<Record<ChartPlotProfile, unknown>> = {
    'chart-data': { rows },
    'chart-category': category,
    'chart-period': { field: 'day', type: 'temporal' },
    'chart-channel': name === 'x' ? category : quantity,
    'chart-position': name === 'x' ? category : quantity,
    'chart-scale-measure': quantity,
    'chart-measure': quantity,
    'chart-quantity': quantity,
    'chart-statuses': { ok: { label: 'On track', tone: 'success' } },
    'chart-color': { field: 'group' },
    'chart-field': { field: 'status' },
    'chart-size': { field: 'other', type: 'quantitative' },
    'chart-axes': axes,
    'chart-domain': [0, 10],
    'chart-line': { field: 'other', label: 'Comparison' },
    'chart-markers': [{ label: 'Goal', value: 5 }],
    'chart-nodes': [
      { id: 'intake', label: 'Intake', column: 0 },
      { id: 'outcome', label: 'Outcome', column: 1 },
    ],
    'chart-links': [{ source: 'intake', target: 'outcome', value: 3 }],
  };
  return values[profile] ?? example(chartPlotProfile(profile));
}

interface PlotBranch {
  readonly properties?: Readonly<Record<string, Record<string, unknown>>>;
  readonly required?: readonly string[];
}
interface ChartDocument {
  readonly $defs?: {
    readonly 'ki-chart'?: {
      readonly properties: {
        readonly props: PlotBranch & {
          readonly anyOf: readonly PlotBranch[];
          readonly $defs?: Readonly<Record<string, Record<string, unknown>>>;
        };
      };
    };
  };
}

function chartShape(artifact: Record<string, unknown>) {
  return (artifact as ChartDocument).$defs?.['ki-chart']?.properties.props;
}

// Compile reusable property profiles once across the 1,177 generated
// vocabularies. The smaller differential above compiles whole documents
// and checks the chart branch in both tree locations.
function chartValidator(
  ajv: Ajv2020,
): (shape: ReturnType<typeof chartShape>, props: Record<string, unknown>) => boolean {
  const checks = new Map<string, ReturnType<Ajv2020['compile']>>();
  return (shape, props) => {
    const plot = shape?.anyOf.find(
      ({ properties }) => properties?.['type']?.['const'] === props['type'],
    );
    if (shape === undefined || plot === undefined) return false;
    const required = [...(shape.required ?? []), ...(plot.required ?? [])];
    if (required.some((name) => !Object.hasOwn(props, name))) return false;
    const properties = { ...shape.properties, ...plot.properties };
    return Object.entries(props).every(([name, value]) => {
      const field = properties[name];
      if (field === undefined) return false;
      const ref = field['$ref'];
      const target = typeof ref === 'string' ? ref.split('/').at(-1) : undefined;
      const rule = target === undefined ? field : shape.$defs?.[target];
      if (rule === undefined) throw new Error(`Unresolved chart profile: ${String(ref)}`);
      const key = JSON.stringify(rule);
      let validate = checks.get(key);
      if (validate === undefined) {
        validate = ajv.compile(rule);
        checks.set(key, validate);
      }
      return validate(value) === true;
    });
  };
}

it('S4 compares chart contracts and guarded rendering for every single and paired prop removal', async () => {
  const resolveCatalogDependency = createRequire(
    new URL('../../catalog/package.json', import.meta.url),
  );
  const { Window } = (await import(
    pathToFileURL(resolveCatalogDependency.resolve('happy-dom')).href
  )) as {
    Window: new () => { document: Document; happyDOM: { close: () => Promise<void> } };
  };
  const realm = new Window();
  const surface = realm.document.createElement('main');
  const names = Object.keys(catalogData.components['ki-chart'].props);
  const removals = [
    [],
    ...names.map((name) => [name]),
    ...names.flatMap((name, index) => names.slice(index + 1).map((other) => [name, other])),
  ];
  const plots = catalogData.components['ki-chart'].props.type.values;
  const plotRemovals = plots.flatMap((name, index) => [
    [name],
    ...plots.slice(index + 1).map((other) => [name, other]),
  ]);
  const samples = chartPlotContracts().map(([type, plot]) => {
    const minimum: Record<string, unknown> = {
      type,
      heading: bar.heading,
      description: bar.description,
      ...Object.fromEntries(
        Object.entries(plot.required).map(([name, profile]) => [name, usableValue(name, profile)]),
      ),
    };
    if (type === 'radar')
      minimum['data'] = { rows: axes.map((segment, index) => ({ segment, amount: index + 1 })) };
    if (type === 'scatter') minimum['x'] = { field: 'other', type: 'quantitative' };
    const optional = Object.fromEntries(
      Object.entries(plot.optional)
        .filter(([name]) => name !== 'href-field')
        .map(([name, profile]) => [name, usableValue(name, profile)]),
    );
    return { type, minimum, all: { ...minimum, ...optional } };
  });
  const ajv = new Ajv2020({
    strict: false,
    addUsedSchema: false,
    validateSchema: false,
    code: { optimize: 0 },
  });
  const validate = chartValidator(ajv);
  const failures: string[] = [];
  let cases = 0;
  let omissionChecks = 0;
  try {
    for (const [removed, catalog] of [
      ...removals.map((removed) => [removed, filtered(...removed)] as const),
      ...plotRemovals.map((plots) => [[], withoutPlots(...plots)] as const),
      ...names.flatMap((name) =>
        plots.map((plot) => [[name], narrowPlots(filtered(name), [plot])] as const),
      ),
    ]) {
      const full = chartShape(artifact(uiSpecJsonSchema(catalog, options)));
      const detail = uiSpecComponentJsonSchema(catalog, 'ki-chart', options);
      const contract = detail.ok ? chartShape(detail.artifact) : undefined;
      for (const { type, minimum, all } of samples) {
        const plot = contract?.anyOf.find(
          ({ properties }) => properties?.['type']?.['const'] === type,
        );
        if (plot !== undefined) {
          const available = Object.fromEntries(
            Object.entries(minimum).filter(([name]) => !removed.includes(name)),
          );
          const required = plot.required?.filter((name) => name !== 'type') ?? [];
          for (const prop of [undefined, ...required]) {
            const props = Object.fromEntries(
              Object.entries(available).filter(([name]) => name !== prop),
            );
            const node = { component: 'ki-chart', props };
            const accepts = prop === undefined;
            for (const input of [document(node), nested(node)]) {
              const result = renderUiSpec(input, { catalog, surface });
              if (
                validate(full, props) !== accepts ||
                validate(contract, props) !== accepts ||
                result.ok !== accepts ||
                (prop !== undefined &&
                  !result.diagnostics.some(
                    ({ rule, path }) =>
                      rule === 'missing-required-prop' && path.endsWith(`.props.${prop}`),
                  ))
              ) {
                failures.push(JSON.stringify({ type, removed, omitted: prop, result }));
              }
              omissionChecks += 1;
            }
          }
        }
        const cleaned = Object.fromEntries(
          Object.entries(all).filter(([name]) => !removed.includes(name)),
        );
        const restored = Object.fromEntries(removed.map((name) => [name, all[name] ?? 123]));
        for (const props of [minimum, all, cleaned, { ...cleaned, ...restored }]) {
          const node = { component: 'ki-chart', props };
          const detailAccepts = validate(contract, props);
          const accepts = validate(full, props);
          for (const input of [document(node), nested(node)]) {
            const rendered = renderUiSpec(input, { catalog, surface });
            if (accepts !== detailAccepts || accepts !== rendered.ok) {
              failures.push(
                JSON.stringify({ type, removed, props, accepts, detailAccepts, rendered }),
              );
            }
            cases += 1;
          }
        }
      }
    }
    expect(cases).toBe(196_768);
    expect(omissionChecks).toBeGreaterThan(0);
    console.log(
      `Chart render differential: ${String(cases)} general and ${String(omissionChecks)} required/optional checks`,
    );
    expect(failures).toEqual([]);
  } finally {
    await realm.happyDOM.close();
  }
}, 240_000);

it('S4 histogram x rejects ordinal channels and accepts quantitative channels in both schemas and preflight', () => {
  const catalog = filtered('highlight');
  const full = chartShape(artifact(uiSpecJsonSchema(catalog, options)));
  const contract = chartShape(artifact(uiSpecComponentJsonSchema(catalog, 'ki-chart', options)));
  const validate = chartValidator(new Ajv2020({ strict: false }));
  for (const [x, accepted] of [
    [category, false],
    [quantity, true],
  ] as const) {
    const props = {
      heading: bar.heading,
      description: bar.description,
      type: 'histogram',
      data: { rows },
      x,
    };
    expect(validate(full, props)).toBe(accepted);
    expect(validate(contract, props)).toBe(accepted);
    expect(validateUiSpec(document({ component: 'ki-chart', props }), { catalog }).ok).toBe(
      accepted,
    );
  }
});
