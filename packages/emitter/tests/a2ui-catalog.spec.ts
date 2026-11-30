// @spec:263-kimen-a2ui-catalog
import { readFileSync } from 'node:fs';

import Ajv2020 from 'ajv/dist/2020.js';
import { expect, it } from 'vitest';

const read = (file: string): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as Record<string, unknown>;

it('S1 exports component definitions in place and declares the 1.0 function union', () => {
  const catalog = read('../../adapter-a2ui/generated/v1.json');
  expect(catalog['components']).toHaveProperty('KiProgress.properties.props');
  expect(catalog['$defs']).toHaveProperty('anyFunction');
  expect(catalog['protocolVersion']).toBe('1.0');
  expect(catalog).not.toHaveProperty('$ref');
  expect(catalog).not.toHaveProperty('$comment');
  expect(catalog['components']).not.toHaveProperty('KiProgress.allOf');
});

it('S1 rejects table text in both generated component schemas', () => {
  for (const [file, version] of [
    ['v1.json', '1.0'],
    ['v1-v0.9.1.json', 'v0.9.1'],
  ] as const) {
    const catalog = read(`../../adapter-a2ui/generated/${file}`);
    const ajv = new Ajv2020({ strict: false });
    ajv.addSchema(catalog);
    const prefix = version === '1.0' ? '#/components/' : '#/$defs/';
    const accepts = ajv.compile({ $ref: String(catalog['$id']) + prefix + 'Table' });
    expect(accepts({ id: 'root', component: 'Table', slots: { default: ['rows'] } })).toBe(true);
    expect(
      accepts({ id: 'root', component: 'Table', slots: { default: [{ text: 'Not a row' }] } }),
    ).toBe(false);
  }
});

it('S2 keeps both schema identities independent and defines the legacy theme', () => {
  const preferred = read('../../adapter-a2ui/generated/v1.json');
  const legacy = read('../../adapter-a2ui/generated/v1-v0.9.1.json');
  expect(legacy['catalogId']).toBe(legacy['$id']);
  expect(legacy['catalogId']).not.toBe(preferred['$id']);
  expect(legacy['$defs']).toHaveProperty('theme');
});

it.each(['v1.json', 'v1-v0.9.1.json'])(
  'S1 publishes compact schema bytes without description copies (%s)',
  (file) => {
    const output = readFileSync(
      new URL(`../../adapter-a2ui/generated/${file}`, import.meta.url),
      'utf8',
    );
    expect(output).toBe(JSON.stringify(JSON.parse(output)) + '\n');
    expect(output).not.toMatch(/"description":"[^"]+"/u);
  },
);

it('S1 validates the 1.0 export against the upstream catalog definition offline', () => {
  const definition = read('../../adapter-a2ui/tests/fixtures/upstream/v1-catalog-definition.json');
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  // This catalog emits no metadata extensions. Resolve the upstream reference
  // with a closed schema so an extension cannot pass this offline fixture.
  ajv.addSchema({
    $id: 'https://a2ui.org/specification/v1_0/common_types.json',
    $defs: { Extensions: false },
  });
  const accepts = ajv.compile(definition);
  const catalog = read('../../adapter-a2ui/generated/v1.json');
  expect(accepts(catalog), JSON.stringify(accepts.errors)).toBe(true);
  expect(accepts({ ...catalog, $ref: '#/$defs/anyComponent' })).toBe(false);
  expect(
    accepts({
      ...catalog,
      components: { KiProgress: { $ref: '#/$defs/KiProgress' } },
      $defs: {
        ...(catalog['$defs'] as object),
        KiProgress: {
          properties: { component: { const: 'KiProgress' } },
        },
      },
    }),
  ).toBe(false);
});

it.each([
  ['v1.json', '1.0', '@path'],
  ['v1-v0.9.1.json', 'v0.9.1', 'path'],
])(
  'S2 resolves catalog fragments from the documented envelope shape for %s',
  (file, version, pathKey) => {
    const catalog = read(`../../adapter-a2ui/generated/${file}`);
    const id = String(catalog['catalogId']);
    const modern = version === '1.0';
    const ajv = new Ajv2020({ strict: false });
    ajv.addSchema(catalog);
    // A2UI composes ComponentCommon with the catalog fragment in 1.0.
    // 0.9.1 delegates the whole component and optional theme to the catalog.
    const component = { $ref: `${id}#/$defs/anyComponent` };
    const entry = modern
      ? {
          allOf: [
            component,
            {
              type: 'object',
              required: ['id'],
              properties: {
                id: { type: 'string', pattern: '^[\\p{XID_Start}_][\\p{XID_Continue}]*$' },
              },
            },
          ],
          unevaluatedProperties: false,
        }
      : component;
    const accepts = ajv.compile({
      type: 'object',
      required: ['version', 'createSurface'],
      properties: {
        version: { const: version },
        createSurface: {
          type: 'object',
          required: ['surfaceId', 'catalogId'],
          properties: {
            surfaceId: { type: 'string' },
            catalogId: { const: id },
            ...(modern
              ? { components: { type: 'array', items: entry } }
              : { theme: { $ref: `${id}#/$defs/theme` } }),
          },
        },
      },
    });
    const progress = {
      id: 'root',
      component: 'KiProgress',
      props: { label: 'Uploads', value: { [pathKey]: '/count' } },
    };
    const message = {
      version,
      createSurface: {
        surfaceId: 'draft',
        catalogId: id,
        ...(modern ? { components: [progress] } : { theme: {} }),
      },
    };
    expect(accepts(message), JSON.stringify(accepts.errors)).toBe(true);
    if (!modern) {
      expect(
        accepts({
          ...message,
          createSurface: { ...message.createSurface, theme: { primaryColor: 'red' } },
        }),
      ).toBe(false);
      const acceptsUpdate = ajv.compile({
        type: 'object',
        properties: {
          updateComponents: {
            type: 'object',
            properties: {
              components: { type: 'array', items: entry },
            },
          },
        },
      });
      expect(
        acceptsUpdate({ updateComponents: { surfaceId: 'draft', components: [progress] } }),
      ).toBe(true);
    } else {
      expect(
        accepts({
          ...message,
          createSurface: {
            ...message.createSurface,
            components: [{ ...progress, id: 'bad-id' }],
          },
        }),
      ).toBe(false);
    }
  },
);

it('S4 limits 1.0 context functions to explicit supported catalogs and the system call', () => {
  const ajv = new Ajv2020({ strict: false });
  const catalog = read('../../adapter-a2ui/generated/v1.json');
  ajv.addSchema(catalog);
  const accepts = ajv.compile({ $ref: String(catalog['$id']) + '#/components/KiButton' });
  const button = (value: unknown) => ({
    component: 'KiButton',
    action: { event: { name: 'commit', context: { value } } },
  });
  const basic = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json';
  const format = { '@call': 'formatString', args: { value: 'Ship' } };
  expect(accepts(button({ ...format, catalogId: basic }))).toBe(true);
  expect(accepts(button({ '@call': '@index' }))).toBe(true);
  expect(accepts(button({ '@call': '@index', catalogId: basic }))).toBe(false);
  expect(accepts(button(format))).toBe(false);
  expect(accepts(button({ '@invented': true }))).toBe(false);
  expect(accepts(button({ '@@note': ['literal', null] }))).toBe(true);
});
