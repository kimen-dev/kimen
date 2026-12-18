// @spec:256-catalog-blocks
import { catalogData, getBlock, listBlocks, validateUiSpec } from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { expect, it } from 'vitest';

import { catalogPrompt, normalizeEmission, uiSpecJsonSchema } from '../src/index.js';
import { strictBlockSchema } from '../src/blocks.js';

it('S5 derives blocks from the selected catalog and glyph vocabulary in both targets', () => {
  // Validate a handful of examples without optimizing Ajv's generated code for the full catalog.
  const ajv = new Ajv2020({ strict: false, code: { optimize: false } });
  for (const target of ['draft-2020-12', 'openai-strict'] as const) {
    const schema = uiSpecJsonSchema(catalogData, { target });
    expect(schema.ok, JSON.stringify(schema.issues)).toBe(true);
    if (!schema.ok) throw new Error(JSON.stringify(schema.issues));
    const defs = schema.artifact['$defs'];
    for (const { id } of listBlocks()) {
      expect(defs).toHaveProperty(`block:${id}`);
    }
    if (target === 'draft-2020-12') {
      const accepts = ajv.compile(schema.artifact);
      for (const { id } of listBlocks()) {
        expect(accepts(getBlock(id)?.example), JSON.stringify(accepts.errors)).toBe(true);
      }
    }
  }
  const full = catalogPrompt(catalogData);
  expect(full.ok && full.artifact).toContain('## Blocks');
  const subset = uiSpecJsonSchema(catalogData, { components: ['ki-button'] });
  if (!subset.ok) throw new Error(JSON.stringify(subset.issues));
  for (const { id } of listBlocks()) {
    expect(subset.artifact['$defs']).not.toHaveProperty(`block:${id}`);
  }
  const acceptsSubset = ajv.compile(subset.artifact);
  expect(
    acceptsSubset({ version: 1, root: { component: 'ki-button', slots: { '': ['Save'] } } }),
  ).toBe(true);
  expect(acceptsSubset(getBlock('states')?.example)).toBe(false);
  const prompt = catalogPrompt(catalogData, { icons: ['arrow-right'] });
  if (!prompt.ok) throw new Error(JSON.stringify(prompt.issues));
  expect(prompt.artifact).toContain('## Blocks');
  expect(prompt.artifact).not.toContain('### onboarding');
});

it('normalizes known optional block fields and preserves unknown data for the validator', () => {
  const example = getBlock('states')?.example;
  const spec = { ...example, root: { ...example?.root, query: null } };
  expect(validateUiSpec(normalizeEmission(spec)).ok).toBe(true);
  const firstUse = {
    ...spec,
    root: { ...example?.root, kind: 'first-use', template: null },
  };
  delete (firstUse.root as Record<string, unknown>)['query'];
  expect(validateUiSpec(normalizeEmission(firstUse)).ok).toBe(true);
  const invalid = { ...spec, root: { ...spec.root, template: null } };
  expect(validateUiSpec(normalizeEmission(invalid)).ok).toBe(false);
});

it('normalizes strict Create Record sections with field placeholders and encoded schemas', () => {
  const block = getBlock('create-record');
  if (block === undefined) throw new Error('Missing Create Record example');
  const base = { key: 'basics', title: 'Basics', why: 'Workspace identity.' };
  const inline = {
    ...base,
    fields: [{ key: 'name', type: 'text', label: 'Name', value: null, required: null, help: null }],
  };
  const properties = { name: { type: 'string', title: 'Name' } };
  const schema = { type: 'object', properties: JSON.stringify(properties), required: ['name'] };
  const defs = JSON.stringify({ basics: { type: 'object', properties, required: ['name'] } });
  const sections = [inline, { ...base, schema }, { ...base, schema: { $ref: '#/defs/basics' } }];
  for (const section of sections) {
    const spec = { ...block.example, root: { ...block.example.root, defs, sections: [section] } };
    expect(validateUiSpec(normalizeEmission(spec)).ok).toBe(true);
  }
  const invalid = {
    ...block.example,
    root: {
      ...block.example.root,
      sections: [{ ...base, schema: { ...schema, properties: 'not JSON' } }],
    },
  };
  expect(validateUiSpec(normalizeEmission(invalid)).ok).toBe(false);
});

it.each([
  ['dashboard', 'table', 'tones'],
  ['list-detail', 'list', 'badgeTones'],
])('keeps %s tone records compatible with both schema targets', (id, section, field) => {
  const block = getBlock(id);
  if (block === undefined) throw new Error(`Missing ${id} example`);
  const ajv = new Ajv2020({ strict: false });
  const draft = ajv.compile(block.slotSchema);
  const strict = strictBlockSchema(block.slotSchema);
  const path = ['properties', section, 'properties', field];
  expect(block.slotSchema).toHaveProperty([...path, 'propertyNames']);
  expect(strict).toHaveProperty(path, {
    anyOf: [expect.objectContaining({ type: 'string' }), { type: 'null' }],
  });
  expect(JSON.stringify(strict)).not.toContain('"propertyNames"');

  const withTones = (tones: unknown) => ({
    ...block.example,
    root: {
      ...block.example.root,
      [section]: { ...(block.example.root[section] as object), [field]: tones },
    },
  });
  const tones = { Open: 'info', Done: 'success' };
  const authored = withTones(tones);
  expect(draft(authored.root)).toBe(true);
  expect(normalizeEmission(withTones(JSON.stringify(tones)))).toEqual(authored);
  expect(validateUiSpec(authored).ok).toBe(true);
  expect(validateUiSpec(normalizeEmission(withTones('{"Open":"invalid"}'))).ok).toBe(false);
});

it('publishes the same field-key restriction as Settings preflight', () => {
  const block = getBlock('settings');
  if (block === undefined) throw new Error('Missing settings example');
  const validate = new Ajv2020({ strict: false }).compile(block.slotSchema);
  const root = structuredClone(block.example.root) as { cards?: { fields: { key: string }[] }[] };
  expect(validate(root)).toBe(true);
  const first = root.cards?.[0]?.fields[0];
  if (first === undefined) throw new Error('Settings example has no first field');
  first.key = 'name';
  expect(validate(root)).toBe(false);
  const [issue] = validateUiSpec({ ...block.example, root }).issues;
  expect(issue?.message).toContain('name');
  expect(issue?.path).toBe('root.cards.0.fields.0.key');
});

it('encodes the States variant requirements in discovery', () => {
  const states = getBlock('states');
  if (states === undefined) throw new Error('Missing states example');
  const ajv = new Ajv2020({ strict: false });
  const acceptsState = ajv.compile(states.slotSchema);
  const state = { ...states.example.root };
  delete state['query'];
  expect(acceptsState({ ...state, kind: 'error' })).toBe(false);
  expect(
    acceptsState({
      ...state,
      kind: 'error',
      copyLabel: 'Copy ID',
      errorId: '0001',
      errorIdLabel: 'Error ID',
    }),
  ).toBe(true);
  expect(acceptsState({ ...state, kind: 'no-access', query: 'stale' })).toBe(false);
});

it('requires exactly one Pricing recommendation in discovery', () => {
  const pricing = getBlock('pricing');
  if (pricing === undefined) throw new Error('Missing pricing example');
  const acceptsPricing = new Ajv2020({ strict: false }).compile(pricing.slotSchema);
  const plans = pricing.example.root['plans'] as { recommendation?: string }[];
  const plain = structuredClone(plans);
  for (const plan of plain) delete plan.recommendation;
  expect(acceptsPricing({ ...pricing.example.root, plans: plain })).toBe(false);
  expect(
    acceptsPricing({
      ...pricing.example.root,
      plans: plain.map((plan) => ({ ...plan, recommendation: 'Recommended' })),
    }),
  ).toBe(false);
  expect(acceptsPricing(pricing.example.root)).toBe(true);
});

it.each(['full', 'compact'] as const)(
  'teaches all variants with one compact example per block in %s mode',
  (mode) => {
    const prompt = catalogPrompt(catalogData, mode === 'compact' ? { verbosity: 'compact' } : {});
    if (!prompt.ok) throw new Error(JSON.stringify(prompt.issues));
    const section = prompt.artifact.split('## Blocks')[1]?.split('## Components')[0] ?? '';
    expect(section.match(/```json/gu)).toHaveLength(listBlocks().length);
    expect(section).toContain('first-use');
    expect(section).toContain('no-results');
    expect(section).toContain('no-access');
    expect(section).toContain('errorId');
    expect(section.length).toBeLessThan(9500);
    const examples = section.split('\n').filter((line) => line.startsWith('{'));
    expect(examples).toHaveLength(listBlocks().length);
    for (const example of examples) {
      expect(validateUiSpec(JSON.parse(example)).ok).toBe(true);
    }
  },
);
