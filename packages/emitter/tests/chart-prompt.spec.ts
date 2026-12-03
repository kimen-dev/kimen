// @spec:301-catalog-host-options
import { catalogData } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { uiSpecComponentJsonSchema } from '../src/compact.js';
import { catalogPrompt as rootPrompt, uiSpecJsonSchema } from '../src/index.js';
import { catalogPrompt } from '../src/prop-aware-prompt.js';

const tag = 'ki-chart';
const chart = catalogData.components[tag];

function filterChart(removed: readonly string[], removePlots: readonly string[] = []) {
  const props = Object.fromEntries(
    Object.entries(chart.props).filter(([name]) => !removed.includes(name)),
  );
  if (removePlots.length > 0) {
    props['type'] = {
      ...chart.props.type,
      values: chart.props.type.values.filter((type) => !removePlots.includes(type)),
    };
  }
  return {
    ...catalogData,
    components: { 'ki-card': catalogData.components['ki-card'], [tag]: { ...chart, props } },
  };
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
  for (const prompt of [rootPrompt, catalogPrompt]) {
    const result = prompt(filterChart(['x']), { verbosity: 'compact' });
    expect(result.ok && result.artifact).toContain('`type` (enum: "sankey"');
    expect(result.ok && chartBlock(result.artifact)).not.toContain('`bins`');
    expect(result.ok && chartBlock(result.artifact)).toContain(
      'sankey: required nodes, links; optional highlight',
    );
  }
});

interface Contract {
  readonly $defs: {
    readonly 'ki-chart'?: {
      readonly properties: {
        readonly props: {
          readonly properties: Readonly<Record<string, unknown>>;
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

function readFields(text: string | undefined): string[] {
  return text?.split(', ').filter(Boolean).sort() ?? [];
}

it('S4 compares required and optional chart fields with both schemas for every single and paired removal', () => {
  const removals = singlesAndPairs(Object.keys(chart.props));
  const plotsRemoved = singlesAndPairs(chart.props.type.values);
  const disagreements: string[] = [];
  let checked = 0;
  for (const [catalog, label] of [
    ...removals.map((removed) => [filterChart(removed), removed.join(', ')] as const),
    ...plotsRemoved.map((removed) => [filterChart([], removed), removed.join(', ')] as const),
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
    const offered = [
      ...common,
      ...[...plotProps.values()].flatMap(({ required, optional }) => [...required, ...optional]),
    ];
    for (const prompt of [rootPrompt, catalogPrompt]) {
      for (const closedTree of [false, true]) {
        for (const verbosity of [undefined, 'compact'] as const) {
          const result = prompt(catalog, {
            verbosity,
            closedTree,
            guidance: 'available-props',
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
                { required: readFields(required), optional: readFields(optional) },
              ],
            ),
          );
          if (
            types.join() !== [...plotProps.keys()].sort().join() ||
            names.join() !== [...new Set(offered)].sort().join() ||
            plots.size !== plotProps.size ||
            [...plotProps].some(([name, fields]) => {
              const shown = plots.get(name);
              return (
                shown?.required.join() !== fields.required.join() ||
                shown.optional.join() !== fields.optional.join()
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
  expect(checked).toBe(10_136);
  expect(disagreements).toEqual([]);
  console.log(
    `Chart prompt differential: ${String(checked)} artifacts, 0 enum or property disagreements`,
  );
});
