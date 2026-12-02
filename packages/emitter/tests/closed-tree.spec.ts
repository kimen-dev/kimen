// @spec:301-catalog-host-options
import { catalogData, getBlock, validateUiSpec } from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { catalogPrompt, repairPrompt, uiSpecJsonSchema } from '../src/index.js';
import { uiSpecCompactJsonSchema, uiSpecComponentJsonSchema } from '../src/compact.js';

describe('closed tree artifacts', () => {
  it('S9 advertises only literal catalog nodes across prompt and schemas', () => {
    const options = { closedTree: true, components: ['ki-card', 'p'] } as const;
    const prompt = catalogPrompt(catalogData, options);
    expect(prompt.ok && prompt.artifact).toContain('### <ki-card>');
    expect(prompt.ok && prompt.artifact).not.toMatch(/### <p>|## Blocks|<a[ >]|native anchor/u);

    const root = { component: 'ki-card', slots: { '': ['Sample'] } };
    for (const result of [
      uiSpecJsonSchema(catalogData, options),
      uiSpecCompactJsonSchema(catalogData, options),
      uiSpecComponentJsonSchema(catalogData, 'ki-card', options),
    ]) {
      if (!result.ok) throw new Error(JSON.stringify(result.issues));
      const validate = new Ajv2020({ strict: false }).compile(result.artifact);
      expect(validate({ root, version: 1 })).toBe(true);
      for (const child of [{ component: 'p' }, { block: 'states' }]) {
        expect(validate({ root: { ...root, slots: { '': [child] } }, version: 1 })).toBe(false);
      }
    }

    const example = getBlock('states')?.example;
    expect(example).toBeDefined();
    for (const derive of [uiSpecJsonSchema, uiSpecCompactJsonSchema]) {
      const open = derive(catalogData);
      const closed = derive(catalogData, { closedTree: true });
      expect(JSON.stringify(open)).toContain('"block:states"');
      expect(JSON.stringify(closed)).not.toContain('"block:states"');
    }
    const strict = uiSpecJsonSchema(catalogData, { ...options, target: 'openai-strict' });
    expect(strict.ok && JSON.stringify(strict.artifact)).not.toContain('#/$defs/p');
    expect(uiSpecComponentJsonSchema(catalogData, 'p', options)).toMatchObject({
      issues: [{ code: 'unknown-component', value: 'p' }],
      ok: false,
    });
  });

  it('S10 turns a closed-tree diagnostic into one repair message', () => {
    const report = validateUiSpec({ root: { component: 'p' }, version: 1 }, { closedTree: true });
    const repair = repairPrompt(report);
    expect(repair).toContain('native-primitive-not-allowed');
    expect(repair).toContain('root.component');
  });
});
