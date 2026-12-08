// @spec:301-catalog-host-options
import { createHash } from 'node:crypto';
import { catalogData, createCatalog, validateUiSpec } from '@kimen/catalog';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { type Derivation, uiSpecJsonSchema, uiSpecTool } from '../src/index.js';
import {
  uiSpecCompactJsonSchema,
  uiSpecComponentJsonSchema,
  uiSpecJsonSchema as hostSchema,
} from '../src/compact.js';
import { catalogPrompt as hostPrompt } from '../src/prop-aware-prompt.js';
import { withFixtureElementsVersion } from './elements-version-fixture.js';

const options = { components: ['ki-badge', 'ki-card', 'ki-chart'] };

function artifact(result: Derivation<Record<string, unknown>>) {
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.artifact;
}

function compile(schema: Record<string, unknown>) {
  return new Ajv2020({ strict: false }).compile(schema);
}

describe('compact UI spec schemas', () => {
  it.each([
    ['incompatible required fields', true, undefined, ['bins', 'nodes']],
    ['an empty integer range', false, 0, ['bins']],
  ] as const)(
    'S15 rejects a chart with %s before it can emit an artifact',
    (_case, requireNodes, maximum, fields) => {
      const stock = catalogData.components['ki-chart'];
      const props = {
        ...stock.props,
        nodes: { ...stock.props.nodes, ...(requireNodes && { required: true }) },
        bins: {
          ...stock.props.bins,
          required: true,
          ...(maximum === undefined ? {} : { maximum }),
        },
      };
      const registration = createCatalog({ components: { 'ki-chart': { ...stock, props } } });
      if (registration.ok) {
        const result = uiSpecTool(registration.catalog);
        if (result.ok) compile(result.artifact.inputSchema);
      }
      expect(registration).toMatchObject({
        ok: false,
        issues: [{ code: 'malformed-constraint', path: 'definition.components.ki-chart.props' }],
      });
      for (const field of fields) expect(registration.issues[0]?.message).toContain(field);
    },
  );

  it.each([false, true])(
    'S14 schema, prompt and validator agree on chart bounds (restricted %s)',
    (restricted) => {
      const stock = catalogData.components['ki-chart'];
      const registered = createCatalog({
        components: {
          'ki-chart': {
            ...stock,
            props: {
              ...stock.props,
              ...(restricted && { type: { ...stock.props.type, values: ['histogram'] } }),
              bins: { ...stock.props.bins, maximum: 3 },
              'bin-width': { ...stock.props['bin-width'], minimum: 1 },
            },
          },
        },
      });
      if (!registered.ok) throw new Error(JSON.stringify(registered.issues));
      const { catalog } = registered;
      const opts = { components: ['ki-chart'] };
      const schemas = [
        ...(restricted ? [] : [uiSpecJsonSchema(catalog, opts)]),
        hostSchema(catalog, opts),
        uiSpecComponentJsonSchema(catalog, 'ki-chart', opts),
      ].map((result) => compile(artifact(result)));
      const prompt = hostPrompt(catalog, opts);
      expect(prompt.ok && prompt.artifact).toContain(
        'bin-count-bins: {"type":"integer","minimum":1,"maximum":3}',
      );
      expect(prompt.ok && prompt.artifact).not.toMatch(/^ {2}- bin-count: .*"maximum":100/mu);
      for (const [field, values] of [
        [
          'bins',
          [
            [0, false],
            [1, true],
            [2, true],
            [3, true],
            [4, false],
            [3.5, false],
            ['3', false],
          ],
        ],
        [
          'bin-width',
          [
            [0, false],
            [0.5, false],
            [1, true],
            [2, true],
          ],
        ],
      ] as const) {
        for (const [value, accepted] of values) {
          const sample = {
            version: 1,
            root: {
              component: 'ki-chart',
              props: {
                type: 'histogram',
                heading: 'Runs',
                description: 'Daily runs',
                data: { rows: [{ runs: 1 }] },
                x: { field: 'runs', type: 'quantitative' },
                [field]: value,
              },
            },
          };
          expect(validateUiSpec(sample, { catalog }).ok, `${field}=${JSON.stringify(value)}`).toBe(
            accepted,
          );
          for (const schema of schemas)
            expect(schema(sample), `${field}=${JSON.stringify(value)}`).toBe(accepted);
        }
      }
    },
  );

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
        '173ee5d4e024a425ef18fff1eada2e3c70d2cd7ec9a44ede476fe264ccaa5048',
      ],
      [
        uiSpecJsonSchema(catalogData, { target: 'openai-strict' }),
        'dedd92ce2178e6c90b5847d2ef785eb095cb9335684b36d8079acf3d4ac716b7',
      ],
    ] as const) {
      expect(
        createHash('sha256')
          .update(withFixtureElementsVersion(JSON.stringify(artifact(result)), ')'))
          .digest('hex'),
      ).toBe(hash);
    }
  });
});
