// @spec:301-catalog-host-options
import { catalogData, chartPlotContracts } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { uiSpecComponentJsonSchema, uiSpecJsonSchema } from '../src/compact.js';
import { catalogPrompt, restrictCatalog } from '../src/prop-aware-prompt.js';

const tag = 'ki-chart';
const chart = catalogData.components[tag];

function filterChart(removed: readonly string[], removePlots: readonly string[] = []) {
  const props = Object.fromEntries(
    Object.entries(chart.props).filter(([name]) => !removed.includes(name)),
  );
  if (removePlots.length > 0 && !removed.includes('type')) {
    props['type'] = {
      ...chart.props.type,
      values: chart.props.type.values.filter((type) => !removePlots.includes(type)),
    };
  }
  return restrictCatalog(catalogData, {
    'ki-card': catalogData.components['ki-card'],
    [tag]: { ...chart, props },
  });
}

function singlesAndPairs(names: readonly string[]): string[][] {
  return names.flatMap((name, index) => [
    [name],
    ...names.slice(index + 1).map((other) => [name, other]),
  ]);
}

function chartBlock(prompt: string): string {
  return prompt.split(`### <${tag}>\n`)[1]?.split('\n\n')[0] ?? '';
}

it('S4 both prompts offer only Sankey and no histogram bins when x is removed', () => {
  for (const guidance of [undefined, 'available-props'] as const) {
    const result = catalogPrompt(filterChart(['x']), { verbosity: 'compact', guidance });
    expect(result.ok && result.artifact).toContain('`type` (enum: "sankey"');
    expect(result.ok && chartBlock(result.artifact)).not.toContain('`bins`');
    expect(result.ok && chartBlock(result.artifact)).toContain(
      'sankey: required nodes (chart-nodes), links (chart-links); optional highlight (string)',
    );
  }
});

interface Contract {
  readonly $defs: {
    readonly 'ki-chart'?: {
      readonly properties: {
        readonly props: {
          readonly properties: Readonly<Record<string, unknown>>;
          readonly $defs?: Readonly<Record<string, unknown>>;
          readonly anyOf: readonly {
            readonly required: readonly string[];
            readonly properties: Readonly<Record<string, unknown>> & {
              readonly type: { readonly const: string };
            };
          }[];
        };
      };
    };
  };
}

function readFields(text: string): Map<string, string> {
  return new Map(
    Array.from(text.matchAll(/([\w-]+) \(([\w-]+)\)/gu), ([, name, profile]) => [
      name ?? '',
      profile ?? '',
    ]),
  );
}

it('S4 compares required and optional chart fields with both schemas for every single and paired removal', () => {
  const removals = singlesAndPairs(Object.keys(chart.props));
  const plotsRemoved = singlesAndPairs(chart.props.type.values);
  const mixed = Object.keys(chart.props).flatMap((prop) =>
    chart.props.type.values.map(
      (plot) => [filterChart([prop], [plot]), `${prop} | ${plot}`] as const,
    ),
  );
  const disagreements: string[] = [];
  let checked = 0;
  for (const [catalog, label] of [
    ...removals.map((removed) => [filterChart(removed), removed.join(', ')] as const),
    ...plotsRemoved.map((removed) => [filterChart([], removed), removed.join(', ')] as const),
    ...mixed,
  ]) {
    const contract = uiSpecComponentJsonSchema(catalog, tag);
    const schema = uiSpecJsonSchema(catalog);
    if (!schema.ok) throw new Error(JSON.stringify(schema.issues));
    const full = (schema.artifact as unknown as Contract).$defs[tag]?.properties.props;
    const shape = contract.ok
      ? (contract.artifact as unknown as Contract).$defs[tag]?.properties.props
      : undefined;
    const common = ['type', ...Object.keys(shape?.properties ?? {})];
    const fieldsByPlot = (variants: NonNullable<typeof shape>['anyOf']) =>
      new Map(
        variants.map(({ properties, required }) => [
          properties.type.const,
          {
            required: required.filter((name) => !common.includes(name)).sort(),
            optional: Object.keys(properties)
              .filter((name) => !common.includes(name) && !required.includes(name))
              .sort(),
          },
        ]),
      );
    const plotProps = fieldsByPlot(shape?.anyOf ?? []);
    expect(fieldsByPlot(full?.anyOf ?? []), label).toEqual(plotProps);
    const profiles = new Map(
      chartPlotContracts(catalog.components[tag].props).map(([name, { required, optional }]) => [
        name,
        Object.fromEntries(
          Object.entries({ ...required, ...optional }).filter(([field]) =>
            Object.hasOwn(catalog.components[tag].props, field),
          ),
        ),
      ]),
    );
    for (const guidance of [undefined, 'available-props'] as const) {
      for (const closedTree of [false, true]) {
        for (const verbosity of [undefined, 'compact'] as const) {
          const result = catalogPrompt(catalog, {
            verbosity,
            closedTree,
            guidance,
          } as const);
          if (!result.ok) throw new Error(JSON.stringify(result.issues));
          const text = chartBlock(result.artifact);
          checked += 1;
          if (shape === undefined) {
            if (text) disagreements.push(`${label}: advertised an ineligible chart`);
            continue;
          }
          const enumLine = /\x60type\x60 \(enum: ([^,\n]+)/u.exec(text)?.[1] ?? '';
          const types = [...enumLine.matchAll(/"([^"]+)"/gu)].map((match) => match[1]).sort();
          const names = [...text.matchAll(/^ {2}- `([^`]+)` \(/gmu)]
            .map((match) => match[1])
            .sort();
          const plots = new Map(
            [...text.matchAll(/^ {2}- ([a-z-]+): required ([^;]*); optional (.*)$/gmu)].map(
              ([, plot, required, optional]) => [
                plot,
                { required: readFields(required ?? ''), optional: readFields(optional ?? '') },
              ],
            ),
          );
          const printedProfiles: Record<string, unknown> = Object.fromEntries(
            Array.from(
              text.matchAll(/^ {2}- ([\w-]+): (\{.*\})$/gmu),
              ([, name, json]): [string, unknown] => [
                name ?? '',
                JSON.parse(json ?? '{}') as unknown,
              ],
            ),
          );
          if (
            types.join() !== [...plotProps.keys()].sort().join() ||
            names.join() !== common.sort().join() ||
            Object.keys(printedProfiles).sort().join() !==
              Object.keys(shape.$defs ?? {})
                .sort()
                .join() ||
            plots.size !== plotProps.size ||
            [...plotProps].some(([name, fields]) => {
              const shown = plots.get(name);
              return (
                !shown ||
                [...shown.required.keys()].sort().join() !== fields.required.join() ||
                [...shown.optional.keys()].sort().join() !== fields.optional.join() ||
                [...shown.required, ...shown.optional].some(([field, profile]) => {
                  const advertised = JSON.stringify(printedProfiles[profile]);
                  const draft = full?.anyOf.find(
                    ({ properties }) => properties.type.const === name,
                  );
                  const detail = shape.anyOf.find(
                    ({ properties }) => properties.type.const === name,
                  );
                  return (
                    profile !== profiles.get(name)?.[field] ||
                    advertised !== JSON.stringify(draft?.properties[field]) ||
                    advertised !== JSON.stringify(shape.$defs?.[profile]) ||
                    JSON.stringify(detail?.properties[field]) !==
                      JSON.stringify({
                        $ref: `#/$defs/ki-chart/properties/props/$defs/${profile}`,
                      })
                  );
                })
              );
            })
          ) {
            disagreements.push(
              `${label}: ${types.join(', ')} in ${verbosity ?? 'full'} prompt (closed=${String(closedTree)})`,
            );
          }
        }
      }
    }
  }
  expect(checked).toBe(15_128);
  expect(disagreements).toEqual([]);
  console.log(
    `Chart prompt differential: ${String(checked)} artifacts, 0 enum, field or profile disagreements`,
  );
}, 120_000);

it('S4 histogram x uses a quantitative channel and its bin count keeps the plot limits', () => {
  const catalog = filterChart(['highlight']);
  for (const guidance of [undefined, 'available-props'] as const) {
    const result = catalogPrompt(catalog, { guidance });
    expect(result.ok && chartBlock(result.artifact)).toMatch(
      /histogram: required .*x \(chart-quantity\); optional .*bins \(bin-count\)/u,
    );
    expect(result.ok && chartBlock(result.artifact)).toMatch(
      /bin-count: \{"type":"integer","minimum":1,"maximum":\d+\}/u,
    );
  }
});
