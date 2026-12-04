// @spec:301-catalog-host-options
import { createHash } from 'node:crypto';
import { catalogData } from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { type Derivation, uiSpecJsonSchema } from '../src/index.js';
import { uiSpecCompactJsonSchema, uiSpecComponentJsonSchema } from '../src/compact.js';

const options = { components: ['ki-badge', 'ki-card', 'ki-chart'] };

function artifact(result: Derivation<Record<string, unknown>>) {
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.artifact;
}

function compile(schema: Record<string, unknown>) {
  return new Ajv2020({ strict: false }).compile(schema);
}

describe('compact UI spec schemas', () => {
  it('S3 advertises nested allowed components without full prop detail', () => {
    const schema = artifact(uiSpecCompactJsonSchema(catalogData, options));
    const validate = compile(schema);
    const input = {
      root: {
        component: 'ki-card',
        slots: { '': [{ component: 'ki-badge', props: { tone: 'info' } }] },
      },
      version: 1,
    };
    expect(validate(input)).toBe(true);
    expect(validate({ ...input, root: { component: 'ki-alert' } })).toBe(false);
    expect(validate({ ...input, root: { ...input.root, props: [] } })).toBe(false);
    expect(
      validate({ ...input, root: { ...input.root, slots: { '': [{ component: 'ki-alert' }] } } }),
    ).toBe(false);
    expect(JSON.stringify(schema)).not.toContain('chart-data');
    expect(JSON.stringify(schema).length).toBeLessThan(4000);
  });

  it('S4 returns the full closed plot branches on demand with shared props', () => {
    const full = artifact(uiSpecJsonSchema(catalogData, { components: ['ki-chart'] }));
    const detail = artifact(uiSpecComponentJsonSchema(catalogData, 'ki-chart', options));
    const validate = compile(detail);
    const compare = compile(full);
    const props = {
      data: { rows: [{ category: 'A', value: 12 }] },
      description: 'One day of activity.',
      heading: 'Activity',
      type: 'bar',
      x: { field: 'category', type: 'ordinal' },
      y: { field: 'value', type: 'quantitative' },
    };
    for (const propsCase of [props, { ...props, dots: true }, { ...props, unexpected: 123 }, {}]) {
      const input = { root: { component: 'ki-chart', props: propsCase }, version: 1 };
      expect(validate(input)).toBe(compare(input));
    }
    expect(validate({ root: { component: 'ki-chart', props }, version: 1 })).toBe(true);
    expect(validate({ root: { component: 'ki-badge' }, version: 1 })).toBe(false);
    expect(JSON.stringify(detail).length).toBeLessThan(JSON.stringify(full).length * 0.6);
    expect(uiSpecComponentJsonSchema(catalogData, 'ki-button', options)).toMatchObject({
      issues: [{ code: 'unknown-component', value: 'ki-button' }],
      ok: false,
    });
  });

  it('S5 refuses the compact flow on the strict target', () => {
    const strict = { target: 'openai-strict' } as const;
    for (const result of [
      uiSpecCompactJsonSchema(catalogData, strict),
      uiSpecComponentJsonSchema(catalogData, 'ki-chart', strict),
    ]) {
      expect(result).toMatchObject({
        issues: [{ code: 'invalid-option', path: 'options.target' }],
        ok: false,
      });
    }
  });

  it('preserves the default and OpenAI strict schema bytes', () => {
    for (const [result, hash] of [
      [
        uiSpecJsonSchema(catalogData),
        'cbbac61b46143d0750a4be653604a7440fc50e5977890ee88db437ee91acaf91',
      ],
      [
        uiSpecJsonSchema(catalogData, { target: 'openai-strict' }),
        'c2a99a8f7d86d0474bcd3fda2c3fb63627d9a9b719a52af801d859a38e30004f',
      ],
    ] as const) {
      expect(
        createHash('sha256')
          .update(JSON.stringify(artifact(result)))
          .digest('hex'),
      ).toBe(hash);
    }
  });
});
