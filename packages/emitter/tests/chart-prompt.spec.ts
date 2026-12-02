// @spec:301-catalog-host-options
import { catalogData } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { uiSpecComponentJsonSchema } from '../src/compact.js';
import { catalogPrompt as rootPrompt } from '../src/index.js';
import { catalogPrompt } from '../src/prop-aware-prompt.js';

const tag = 'ki-chart';
const chart = catalogData.components[tag];

function filterChart(removed: readonly string[], removePlots = false) {
  const props = Object.fromEntries(
    Object.entries(chart.props).filter(([name]) => !removed.includes(name)),
  );
  if (removePlots) props['type'] = { ...chart.props.type, values: ['bar', 'sankey'] };
  return {
    ...catalogData,
    components: { 'ki-card': catalogData.components['ki-card'], [tag]: { ...chart, props } },
  };
}

function chartBlock(prompt: string): string {
  return prompt.split(`### <${tag}>\n`)[1]?.split('\n\n')[0] ?? '';
}

it('S4 both prompts offer only Sankey and no histogram bins when x is removed', () => {
  for (const prompt of [rootPrompt, catalogPrompt]) {
    const result = prompt(filterChart(['x']), { verbosity: 'compact' });
    expect(result.ok && result.artifact).toContain('`type` (enum: "sankey"');
    expect(result.ok && chartBlock(result.artifact)).not.toContain('`bins`');
  }
});

interface Contract {
  readonly $defs: {
    readonly 'ki-chart': {
      readonly properties: {
        readonly props: {
          readonly properties: Readonly<Record<string, unknown>>;
          readonly anyOf: readonly {
            readonly properties: Readonly<Record<string, unknown>> & {
              readonly type: { readonly const: string };
            };
          }[];
        };
      };
    };
  };
}

it('S4 compares chart prompt plots and props with the lookup for every single and paired removal', () => {
  const props = Object.keys(chart.props);
  const removals = props.flatMap((name, index) => [
    [name],
    ...props.slice(index + 1).map((other) => [name, other]),
  ]);
  const disagreements: string[] = [];
  let checked = 0;
  for (const [catalog, label] of [
    ...removals.map((removed) => [filterChart(removed), removed.join(', ')] as const),
    [filterChart([], true), 'enum only'] as const,
  ]) {
    const contract = uiSpecComponentJsonSchema(catalog, tag);
    const shape = contract.ok
      ? (contract.artifact as unknown as Contract).$defs[tag].properties.props
      : undefined;
    const plotProps = new Map(
      (shape?.anyOf ?? []).map(({ properties }) => [
        properties.type.const,
        Object.keys(properties)
          .filter((name) => name !== 'type')
          .sort(),
      ]),
    );
    const offered = [
      'type',
      ...Object.keys(shape?.properties ?? {}),
      ...[...plotProps.values()].flat(),
    ];
    for (const prompt of [rootPrompt, catalogPrompt]) {
      for (const verbosity of [undefined, 'compact'] as const) {
        const result = prompt(catalog, { verbosity, guidance: 'available-props' } as const);
        if (!result.ok) throw new Error(JSON.stringify(result.issues));
        const text = chartBlock(result.artifact);
        checked += 1;
        if (shape === undefined) {
          if (text) disagreements.push(`${label}: advertised an ineligible chart`);
          continue;
        }
        const enumLine = /\x60type\x60 \(enum: ([^,\n]+)/u.exec(text)?.[1] ?? '';
        const types = [...enumLine.matchAll(/"([^"]+)"/gu)].map((match) => match[1]).sort();
        const names = [...text.matchAll(/^ {2}- `([^`]+)` \(/gmu)].map((match) => match[1]).sort();
        const plots = new Map(
          [...text.matchAll(/^ {2}- ([a-z-]+): (.*)$/gmu)].map(([, plot, names]) => [
            plot,
            names?.split(', ').filter(Boolean).sort(),
          ]),
        );
        if (
          types.join() !== [...plotProps.keys()].sort().join() ||
          names.join() !== [...new Set(offered)].sort().join() ||
          plots.size !== plotProps.size ||
          [...plotProps].some(([name, keys]) => plots.get(name)?.join() !== keys.join())
        ) {
          disagreements.push(`${label}: ${types.join(', ')} in ${verbosity ?? 'full'} prompt`);
        }
      }
    }
  }
  expect(checked).toBe(4_708);
  expect(disagreements).toEqual([]);
  console.log(
    `Chart prompt differential: ${String(checked)} artifacts, 0 enum or property disagreements`,
  );
});
