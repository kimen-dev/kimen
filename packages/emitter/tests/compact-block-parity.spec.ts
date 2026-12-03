// @spec:301-catalog-host-options
import { catalogData, getBlock, listBlocks, validateUiSpec } from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { expect, it } from 'vitest';
import {
  uiSpecCompactJsonSchema,
  uiSpecComponentJsonSchema,
  uiSpecJsonSchema,
} from '../src/compact.js';
import type { Derivation } from '../src/index.js';

import { catalogPrompt } from '../src/prop-aware-prompt.js';

function compile(result: Derivation<Record<string, unknown>>) {
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return new Ajv2020({ strict: false }).compile(result.artifact);
}

it.each(listBlocks())(
  'S3 S4 applies the $id block contract at the root and under a card',
  (summary) => {
    const block = getBlock(summary.id);
    if (block === undefined) throw new Error('Missing advertised block contract');
    const options = { components: [...new Set([...summary.components, 'ki-card'])] };
    const full = compile(uiSpecJsonSchema(catalogData, options));
    const compact = compile(uiSpecCompactJsonSchema(catalogData, options));
    const card = compile(uiSpecComponentJsonSchema(catalogData, 'ki-card', options));
    const valid = block.example.root;
    for (const root of [
      valid,
      { block: summary.id },
      { ...valid, unknownField: true },
      { ...valid, id: 33 },
      { ...valid, component: 'p' },
    ]) {
      const direct = { ...block.example, root };
      const nested = {
        ...block.example,
        root: { component: 'ki-card', slots: { '': [root] } },
      };
      expect(compact(direct)).toBe(full(direct));
      expect(compact(nested)).toBe(full(nested));
      expect(card(nested)).toBe(full(nested));
    }
  },
);

it('S3 S4 withholds a block when its expansion needs a removed field or plot', () => {
  const block = getBlock('dashboard');
  if (!block) throw new Error('Missing dashboard contract');
  const chart = catalogData.components['ki-chart'];
  const withoutX = Object.fromEntries(Object.entries(chart.props).filter(([name]) => name !== 'x'));
  const cases = [
    { ...chart, props: withoutX },
    { ...chart, props: { ...chart.props, type: { ...chart.props.type, values: ['bar'] } } },
  ];
  const options = { components: [...block.components, 'ki-card'] };
  for (const entry of cases) {
    const catalog = {
      ...catalogData,
      restricted: true as const,
      components: { ...catalogData.components, 'ki-chart': entry },
    };
    expect(validateUiSpec(block.example, { catalog }).ok).toBe(false);
    expect(compile(uiSpecJsonSchema(catalog, options))(block.example)).toBe(false);
    expect(compile(uiSpecCompactJsonSchema(catalog, options))(block.example)).toBe(false);
    const nested = {
      ...block.example,
      root: { component: 'ki-card', slots: { '': [block.example.root] } },
    };
    expect(compile(uiSpecComponentJsonSchema(catalog, 'ki-card', options))(nested)).toBe(false);
    for (const guidance of [undefined, 'available-props'] as const) {
      for (const verbosity of [undefined, 'compact'] as const) {
        const prompt = catalogPrompt(catalog, { ...options, verbosity, guidance });
        expect(prompt.ok && prompt.artifact).not.toContain('### dashboard');
      }
    }
  }
});
