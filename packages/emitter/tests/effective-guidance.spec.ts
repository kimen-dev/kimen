// @spec:301-catalog-host-options
import { catalogData, createCatalog, type Catalog, type CatalogEntry } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { catalogPrompt } from '../src/prop-aware-prompt.js';

function narrow(
  tag: keyof typeof catalogData.components,
  removed: readonly string[],
): CatalogEntry {
  const entry = catalogData.components[tag];
  return {
    ...entry,
    props: Object.fromEntries(
      Object.entries(entry.props).filter(([name]) => !removed.includes(name)),
    ),
  };
}

function offer(...entries: readonly CatalogEntry[]): Catalog {
  return {
    ...catalogData,
    components: Object.fromEntries(entries.map((entry) => [entry.tag, entry])),
  };
}

function promptText(result: ReturnType<typeof catalogPrompt>): string {
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.artifact;
}

it('S1 admits chart prose only for an eligible plot that accepts every bound field', () => {
  const base = catalogData.components['ki-chart'];
  const binding = (text: string, props: readonly string[], plots?: readonly string[]) => ({
    field: 'description',
    text,
    props,
    plots,
    closedSafe: true,
  });
  const approvals = [
    binding('Set a custom bucket count.', ['bins'], ['histogram']),
    binding('Show the two ends of each flow.', ['nodes', 'links'], ['sankey']),
    binding('Compare distributions over numeric data.', ['type', 'x', 'data'], ['histogram']),
    binding('This message did not declare a plot.', ['type']),
    binding('This flow uses buckets.', ['nodes', 'bins'], ['sankey', 'histogram']),
  ];
  const chart = (props: CatalogEntry['props']) =>
    offer({
      ...base,
      guidanceProps: Object.keys(base.props),
      description: approvals.map(({ text }) => text).join(' '),
      props,
      propGuidance: approvals,
    });
  const { props } = narrow('ki-chart', ['x']);
  for (const verbosity of [undefined, 'compact'] as const) {
    for (const closedTree of [false, true]) {
      const options = { verbosity, closedTree, guidance: 'available-props' } as const;
      const sankey = promptText(catalogPrompt(chart(props), options));
      expect(sankey).toContain(approvals[1]?.text);
      for (const i of [0, 2, 3, 4]) expect(sankey).not.toContain(approvals[i]?.text);
      const values = base.props.type.values.filter((type) => type !== 'histogram');
      const noHistogram = promptText(
        catalogPrompt(chart({ ...base.props, type: { ...base.props.type, values } }), options),
      );
      expect(noHistogram).toContain(approvals[1]?.text);
      for (const i of [0, 2, 3, 4]) expect(noHistogram).not.toContain(approvals[i]?.text);
      const histogram = promptText(
        catalogPrompt(
          chart({ ...base.props, type: { ...base.props.type, values: ['histogram'] } }),
          options,
        ),
      );
      expect(histogram).toContain(approvals[0]?.text);
      expect(histogram).toContain(approvals[2]?.text);
      for (const i of [1, 3, 4]) expect(histogram).not.toContain(approvals[i]?.text);
    }
  }
});

it('S2 preserves plot declarations from a registered chart and guards inherited prop names', () => {
  const sentence = 'Chart the distribution.';
  const entry = {
    ...catalogData.components['ki-chart'],
    description: sentence,
    propGuidance: [
      {
        field: 'description',
        text: sentence,
        props: ['x', 'data'],
        plots: ['histogram'],
        closedSafe: true,
      },
    ],
  };
  const registration = createCatalog({ components: { 'ki-chart': structuredClone(entry) } });
  if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
  expect(registration.catalog.components['ki-chart']?.propGuidance).toEqual(entry.propGuidance);
  expect(promptText(catalogPrompt(registration.catalog, { closedTree: true }))).toContain(sentence);
  const invalid = createCatalog({
    components: {
      'ki-chart': structuredClone({
        ...entry,
        props: {
          ...entry.props,
          hasOwnProperty: { type: 'string', description: 'Inherited name' },
        },
      }),
    },
  });
  expect(invalid.ok).toBe(false);
  if (!invalid.ok)
    expect(invalid.issues).toContainEqual(
      expect.objectContaining({
        code: 'malformed-constraint',
        path: 'definition.components.ki-chart.props.hasOwnProperty',
      }),
    );
});

it('S1 recommends removable chips only when the chip or its group offers input', () => {
  const chip = catalogData.components['ki-chip'];
  const group = catalogData.components['ki-chip-group'];
  const noType = narrow('ki-chip', ['type']);
  const withoutInput = {
    ...chip,
    props: { ...chip.props, type: { ...chip.props.type, values: ['assist'] } },
  };
  const withoutGroupInput = {
    ...group,
    props: { ...group.props, type: { ...group.props.type, values: ['filter'] } },
  };
  const rule = 'set `removable` to true on input chips';
  const options = { verbosity: 'compact', guidance: 'available-props' } as const;
  expect(promptText(catalogPrompt(offer(noType), options))).not.toContain(rule);
  expect(promptText(catalogPrompt(offer(withoutInput, withoutGroupInput), options))).not.toContain(
    rule,
  );
  expect(promptText(catalogPrompt(offer(chip), options))).toContain(rule);
  expect(promptText(catalogPrompt(offer(noType, group), options))).toContain(rule);
  expect(
    promptText(catalogPrompt(offer(narrow('ki-chip', ['removable']), group), options)),
  ).not.toContain(rule);
});
