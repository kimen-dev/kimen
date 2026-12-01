import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { catalogData, contentModelViolation, textViolation } from '@kimen/catalog';

import { animationCatalog } from '@kimen/catalog/animation';

import { A2UI_PROTOCOLS } from '../dist/index.js';
import {
  animationCatalogId,
  ARIA_LIVE_VALUES,
  kimenCatalogId,
  kimenWireField,
  kimenWireName,
  V1_COMPONENT_ID,
} from '../dist/kimen-wire.js';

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
const wireFields = (record, schema) =>
  Object.fromEntries(
    sorted(record).map(([name, value]) => [kimenWireField(name), schema(name, value)]),
  );
const string = { type: 'string' };
const pointer = { ...string, pattern: '^(?!.*~(?![01])).*$' };
const dynamic = (value, call) => ({
  anyOf: [value, ref('DataBinding'), ...(call ? [ref(call)] : [])],
});

// The same scheme boundary as the renderer, including controls and spaces
// browsers can remove before interpreting a scheme.
const controls = '[\\u0000-\\u0020\\u007f-\\u009f]*';
const scheme = `${controls}[A-Za-z](?:${controls}[A-Za-z0-9+.-])*${controls}:`;
const http = [...'http'].map((char) => `${controls}[${char}${char.toUpperCase()}]`).join('');
const url = { ...string, pattern: `^(?!${scheme})|^${http}(?:${controls}[sS])?${controls}:` };

function contentModel(tag, tags) {
  const parents = tags.filter((parent) => contentModelViolation(parent, tag) === null);
  const children = tags.filter((child) => contentModelViolation(tag, child) === null);
  return {
    ...(parents.length < 10 ? { allowedParents: parents.map(kimenWireName) } : {}),
    ...(children.length < 10 ? { allowedChildren: children.map(kimenWireName) } : {}),
  };
}

function dynamicProp(name, prop, v1) {
  if (prop.scene !== undefined)
    return {
      ...string,
      contentMediaType: 'application/json',
      contentSchema: prop.scene.schema,
    };
  const base = {
    boolean: 'DynamicBoolean',
    number: 'DynamicNumber',
    'number-or-string': 'DynamicNumberOrString',
    string: 'DynamicString',
  }[prop.type];
  if (prop.format === 'idref' || name === 'commandfor') {
    return dynamic(ref('ComponentId'), 'StringFunction');
  }
  if (prop.type === 'enum') {
    return dynamic(
      { enum: [...(prop.values ?? []), ...(prop.deprecatedValues ?? [])] },
      'StringFunction',
    );
  }
  if (prop.type === 'number' && (prop.minimum !== undefined || prop.maximum !== undefined)) {
    return dynamic(
      {
        type: 'number',
        ...(prop.minimum === undefined ? {} : { minimum: prop.minimum }),
        ...(prop.maximum === undefined ? {} : { maximum: prop.maximum }),
      },
      v1 ? 'IndexFunction' : undefined,
    );
  }
  if (prop.type === 'string' && (prop.required === true || prop.format === 'url')) {
    return dynamic(
      {
        ...(prop.format === 'url' ? url : string),
        ...(prop.required === true
          ? { allOf: [{ pattern: prop.allowEmpty === true ? '^$|\\S' : '\\S' }] }
          : {}),
      },
      'StringFunction',
    );
  }
  return ref(base);
}

function componentSchema(tag, entry, v1, tags) {
  const required = sorted(entry.props)
    .filter(([, prop]) => prop.required === true)
    .map(([name]) => kimenWireField(name));
  const events = Object.keys(entry.events);
  const defaultAction = entry.activationEvent !== undefined || events.length === 1;
  const properties = {
    component: { const: kimenWireName(tag) },
    props: closed(
      wireFields(entry.props, (name, value) => dynamicProp(name, value, v1)),
      required,
    ),
    slots: closed(
      wireFields(entry.slots, () =>
        ref(textViolation(tag) === null ? 'SlotChildren' : 'ElementChildren'),
      ),
    ),
    ...(defaultAction ? { action: ref('Action') } : {}),
    ...(events.length === 0
      ? {}
      : {
          events: { ...closed(wireFields(entry.events, () => ref('Action'))), minProperties: 1 },
        }),
  };
  return {
    type: 'object',
    ...(v1
      ? contentModel(tag, tags)
      : { allOf: [ref('ComponentCommon')], unevaluatedProperties: false }),
    properties,
    required: [...(v1 ? [] : ['id']), 'component', ...(required.length > 0 ? ['props'] : [])],
    ...(defaultAction && events.length > 0 ? { not: { required: ['action', 'events'] } } : {}),
  };
}

function documentFor(protocol, catalog, animation = false) {
  const v1 = protocol.family === '1.0';
  const id = animation ? animationCatalogId(protocol.family) : kimenCatalogId(protocol.family);
  const tags = Object.keys(catalog.components).sort();
  const bindingKey = v1 ? '@path' : 'path';
  const callKey = v1 ? '@call' : 'call';
  const template = closed({ componentId: ref('ComponentId'), path: pointer }, [
    'componentId',
    'path',
  ]);
  const refs = (keys, prefix) => keys.map((name) => ({ $ref: `${prefix}/${name}` }));
  const components = Object.fromEntries(
    tags.map((tag) => [
      kimenWireName(tag),
      componentSchema(tag, catalog.components[tag], v1, tags),
    ]),
  );
  const dynamicBoolean = dynamic({ type: 'boolean' });
  const dynamicNumber = dynamic({ type: 'number' }, v1 ? 'IndexFunction' : undefined);
  const dynamicString = dynamic(string, 'StringFunction');
  const anyFunction = { not: {} };
  const shared = {
    anyComponent: {
      oneOf: refs(Object.keys(components), v1 ? '#/components' : '#/$defs'),
      ...(v1 ? { discriminator: { propertyName: 'component' } } : {}),
    },
    anyFunction,
    ComponentId: v1 ? { ...string, pattern: V1_COMPONENT_ID } : string,
    DataBinding: closed({ [bindingKey]: pointer }, [bindingKey]),
    StringFunction: {
      ...closed(
        {
          [callKey]: { enum: protocol.evaluatedFunctions.filter((name) => name !== '@index') },
          args: { type: 'object', additionalProperties: ref('Argument') },
          ...(v1 ? { catalogId: { enum: protocol.basicCatalogIds } } : { returnType: string }),
        },
        [callKey, ...(v1 ? ['catalogId'] : [])],
      ),
      if: { properties: { [callKey]: { const: 'formatString' } } },
      then: { required: ['args'], properties: { args: { required: ['value'] } } },
    },
    ...(v1
      ? {
          IndexFunction: closed(
            {
              '@call': { const: '@index' },
              args: closed({ offset: dynamicNumber }),
            },
            ['@call'],
          ),
        }
      : {}),
    Argument: {
      anyOf: [
        dynamic({ type: ['string', 'number', 'boolean'] }, 'ValueFunction'),
        { type: 'array', items: { type: ['string', 'number', 'boolean'] } },
      ],
    },
    ValueFunction: v1
      ? { anyOf: [ref('StringFunction'), ref('IndexFunction')] }
      : ref('StringFunction'),
    ...(v1
      ? {
          ContextLiteral: {
            anyOf: [
              { type: ['string', 'number', 'boolean', 'null'] },
              { type: 'array', items: ref('ContextLiteral') },
              {
                type: 'object',
                propertyNames: { pattern: '^(?:[^@]|@@|$)' },
                additionalProperties: ref('ContextLiteral'),
              },
            ],
          },
          ContextValue: {
            anyOf: [ref('DataBinding'), ref('ValueFunction'), ref('ContextLiteral')],
          },
        }
      : {}),
    Action: closed(
      {
        event: closed(
          {
            name: { ...string, minLength: 1 },
            context: {
              type: 'object',
              additionalProperties: ref(v1 ? 'ContextValue' : 'Argument'),
            },
            ...(v1 ? { userMessage: dynamicString } : {}),
          },
          ['name'],
        ),
      },
      ['event'],
    ),
    SlotChildren: {
      anyOf: [
        {
          type: 'array',
          items: { anyOf: [ref('ComponentId'), closed({ text: dynamicString }, ['text'])] },
        },
        template,
      ],
    },
    ElementChildren: { anyOf: [{ type: 'array', items: ref('ComponentId') }, template] },
    DynamicBoolean: dynamicBoolean,
    DynamicNumber: dynamicNumber,
    DynamicNumberOrString: dynamic({ type: ['number', 'string'] }, 'ValueFunction'),
    DynamicString: dynamicString,
  };
  const header = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: id,
    title: 'Kimen A2UI catalog',
    catalogId: id,
  };
  if (v1) {
    return {
      ...header,
      protocolVersion: protocol.specVersion,
      components,
      functions: {},
      $defs: shared,
    };
  }
  const accessibility = closed({
    label: dynamicString,
    description: dynamicString,
    live: dynamic({ enum: ARIA_LIVE_VALUES }, 'StringFunction'),
    hidden: dynamicBoolean,
  });
  return {
    ...header,
    $ref: '#/$defs/anyComponent',
    $defs: {
      ...shared,
      theme: closed({}),
      ComponentCommon: { properties: { id: ref('ComponentId'), accessibility } },
      ...components,
    },
  };
}

const directory = process.argv[2] ?? fileURLToPath(new URL('../generated/', import.meta.url));
mkdirSync(directory, { recursive: true });
for (const protocol of A2UI_PROTOCOLS) {
  const name = protocol.family === '1.0' ? 'v1.json' : 'v1-v0.9.1.json';
  writeFileSync(join(directory, name), JSON.stringify(documentFor(protocol, catalogData)) + '\n');
  writeFileSync(
    join(directory, `animation-${name}`),
    JSON.stringify(documentFor(protocol, animationCatalog, true)) + '\n',
  );
}
