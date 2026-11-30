// @spec:256-catalog-blocks
import { catalogData, getBlock, validateUiSpec } from '@kimen/catalog';
import { expect, it } from 'vitest';

import { catalogPrompt, normalizeEmission, uiSpecJsonSchema } from '../src/index.js';

it('S5 derives blocks from the selected catalog and glyph vocabulary in both targets', () => {
  for (const target of ['draft-2020-12', 'openai-strict'] as const) {
    const schema = uiSpecJsonSchema(catalogData, { target });
    expect(schema.ok, JSON.stringify(schema.issues)).toBe(true);
    expect(schema.ok && schema.artifact['$defs']).toMatchObject({
      'block:pricing': { additionalProperties: false },
      'block:settings': { additionalProperties: false },
      'block:states': { additionalProperties: false },
    });
  }
  const full = catalogPrompt(catalogData);
  expect(full.ok && full.artifact).toContain('## Blocks');
  const subset = uiSpecJsonSchema(catalogData, { components: ['ki-button'] });
  expect(subset.ok && subset.artifact['$defs']).not.toHaveProperty('block:states');
  const prompt = catalogPrompt(catalogData, { icons: ['circle-check'] });
  expect(prompt.ok && prompt.artifact).not.toContain('## Blocks');
});

it('normalizes known optional block fields and preserves unknown data for the validator', () => {
  const example = getBlock('states')?.example;
  const spec = { ...example, root: { ...example?.root, template: null } };
  expect(validateUiSpec(normalizeEmission(spec)).ok).toBe(true);
  const invalid = { ...spec, root: { ...spec.root, extra: null } };
  expect(validateUiSpec(normalizeEmission(invalid)).ok).toBe(false);
});
