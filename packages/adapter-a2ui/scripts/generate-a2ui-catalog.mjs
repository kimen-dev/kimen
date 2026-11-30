import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { catalogData } from '@kimen/catalog';

import { A2UI_PROTOCOLS, KIMEN_A2UI_CATALOG_ID } from '../dist/index.js';

const ref = (name) => ({ $ref: `#/$defs/${name}` });
const closed = (properties, required = []) => ({
  type: 'object',
  properties,
  ...(required.length === 0 ? {} : { required }),
  additionalProperties: false,
});
const sorted = (record) =>
  Object.keys(record)
    .sort()
    .map((key) => [key, record[key]]);
const string = { type: 'string' };
const dynamic = (value) => ({ anyOf: [value, ref('DataBinding'), ref('ValueFunction')] });
const commonScalars = {
  DynamicBoolean: dynamic({ type: 'boolean' }),
  DynamicNumber: dynamic({ type: 'number' }),
  DynamicNumberOrString: dynamic({ type: ['number', 'string'] }),
  DynamicString: dynamic(string),
};

function dynamicProp(prop) {
  const shape = propSchema(prop);
  const name = {
    boolean: 'DynamicBoolean',
    number: 'DynamicNumber',
    'number-or-string': 'DynamicNumberOrString',
    string: 'DynamicString',
  }[prop.type];
  return name !== undefined && Object.keys(shape).length === 1 ? ref(name) : dynamic(shape);
}

function propSchema(prop) {
  switch (prop.type) {
    case 'enum':
      return { enum: [...(prop.values ?? []), ...(prop.deprecatedValues ?? [])] };
    case 'number':
      return {
        type: 'number',
        ...(prop.minimum === undefined ? {} : { minimum: prop.minimum }),
        ...(prop.maximum === undefined ? {} : { maximum: prop.maximum }),
      };
    case 'number-or-string':
      return { type: ['number', 'string'] };
    case 'string':
      return {
        ...string,
        ...(prop.required === true ? { pattern: prop.allowEmpty === true ? '^$|\\S' : '\\S' } : {}),
        ...(prop.format === 'url'
          ? { description: 'HTTP(S) URL or relative reference subject to the Kimen URL policy.' }
          : {}),
        ...(prop.format === 'idref'
          ? { description: 'Another component ID in the same surface and template scope.' }
          : {}),
      };
    default:
      return { type: prop.type };
  }
}

function componentSchema(tag, entry) {
  const propNames = sorted(entry.props);
  const required = propNames.filter(([, prop]) => prop.required === true).map(([name]) => name);
  const props = closed(
    Object.fromEntries(propNames.map(([name, prop]) => [name, dynamicProp(prop)])),
    required,
  );
  const slots = closed(
    Object.fromEntries(
      sorted(entry.slots).map(([name, description]) => [
        name,
        { ...ref('SlotChildren'), ...(description === '' ? {} : { description }) },
      ]),
    ),
  );
  const events = sorted(entry.events);
  const defaultAction = entry.activationEvent ?? (events.length === 1 ? events[0][0] : undefined);
  const properties = {
    component: { const: tag },
    props,
    slots,
    ...(defaultAction === undefined
      ? {}
      : {
          action: { ...ref('Action'), description: `Binds the ${defaultAction} event.` },
        }),
    ...(events.length === 0
      ? {}
      : {
          events: {
            ...closed(
              Object.fromEntries(
                events.map(([name, description]) => [
                  name,
                  { ...ref('Action'), ...(description === '' ? {} : { description }) },
                ]),
              ),
            ),
            minProperties: 1,
          },
        }),
  };
  return {
    type: 'object',
    allOf: [ref('ComponentCommon')],
    properties,
    required: ['id', 'component', ...(required.length > 0 ? ['props'] : [])],
    unevaluatedProperties: false,
    ...(defaultAction === undefined || events.length === 0
      ? {}
      : { not: { required: ['action', 'events'] } }),
  };
}

function documentFor(protocol) {
  const v1 = protocol.family === '1.0';
  const bindingKey = v1 ? '@path' : 'path';
  const callKey = v1 ? '@call' : 'call';
  const object = { type: 'object' };
  const shared = {
    DataBinding: closed({ [bindingKey]: string }, [bindingKey]),
    ValueFunction: closed(
      {
        [callKey]: { enum: protocol.evaluatedFunctions },
        args: object,
        ...(v1 ? { catalogId: { enum: protocol.basicCatalogIds } } : { returnType: string }),
      },
      [callKey],
    ),
    Action: closed(
      {
        event: closed(
          {
            name: { ...string, minLength: 1 },
            context: object,
            ...(v1 ? { userMessage: dynamic(string) } : {}),
          },
          ['name'],
        ),
      },
      ['event'],
    ),
    SlotChildren: {
      anyOf: [
        { type: 'array', items: { anyOf: [string, closed({ text: dynamic(string) }, ['text'])] } },
        closed({ componentId: string, path: string }, ['componentId', 'path']),
      ],
    },
  };
  const common = {
    id: string,
    ...(v1
      ? {
          '@catalogId': { const: KIMEN_A2UI_CATALOG_ID },
          '@accessibility': object,
          '@metadata': object,
        }
      : { accessibility: object }),
  };
  const components = Object.fromEntries(
    sorted(catalogData.components).map(([tag]) => [tag, ref(tag)]),
  );
  const defs = {
    ...shared,
    ...commonScalars,
    ComponentCommon: { properties: common },
    ...Object.fromEntries(
      sorted(catalogData.components).map(([tag, entry]) => [tag, componentSchema(tag, entry)]),
    ),
    anyComponent: { oneOf: Object.values(components) },
  };
  const header = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: v1 ? KIMEN_A2UI_CATALOG_ID : KIMEN_A2UI_CATALOG_ID.replace(/\.json$/u, '-v0.9.1.json'),
    $comment: 'Generated from @kimen/catalog by generate-a2ui-catalog.mjs.',
    protocolVersion: protocol.specVersion,
    title: 'Kimen A2UI catalog',
    catalogId: KIMEN_A2UI_CATALOG_ID,
    $ref: '#/$defs/anyComponent',
    components,
    functions: {},
  };
  // One line per definition keeps the document compact and edits reviewable.
  return [
    JSON.stringify(header).slice(0, -1) + ',',
    '  "$defs": {',
    Object.entries(defs)
      .map(([name, schema]) => `    ${JSON.stringify(name)}: ${JSON.stringify(schema)}`)
      .join(',\n'),
    '  }',
    '}',
    '',
  ].join('\n');
}

const directory = process.argv[2] ?? fileURLToPath(new URL('../generated/', import.meta.url));
mkdirSync(directory, { recursive: true });
for (const protocol of A2UI_PROTOCOLS) {
  const name = protocol.family === '1.0' ? 'v1.json' : 'v1-v0.9.1.json';
  writeFileSync(join(directory, name), documentFor(protocol));
}
