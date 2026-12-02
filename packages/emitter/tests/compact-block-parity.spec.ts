// @spec:301-catalog-host-options
import { catalogData, getBlock, listBlocks } from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { expect, it } from 'vitest';
import { uiSpecCompactJsonSchema, uiSpecComponentJsonSchema } from '../src/compact.js';
import { type Derivation, uiSpecJsonSchema } from '../src/index.js';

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
