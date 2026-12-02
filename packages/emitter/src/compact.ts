import {
  type Catalog,
  type CatalogEntry,
  chartPlotContracts,
  chartPlotProfile,
  COLLECT_MAX_ENTRIES,
  isChartPlotField,
  NATIVE_PRIMITIVE_TAGS,
} from '@kimen/catalog';
import { emissionBlocks } from './blocks.js';
import {
  type Derivation,
  failure,
  invalidOption,
  isNonblank,
  resolveEntries,
  success,
} from './issues.js';
import {
  actionName,
  closedObject,
  componentBranch,
  type DerivationOptions,
  NODE_ID,
  propSchema,
  pruneUndefined,
  schemaDocument,
  structuredPropSchema,
} from './schema.js';

function sharedChartProps(entry: CatalogEntry): Record<string, unknown> {
  const common = Object.entries(entry.props).filter(
    ([name]) => name !== 'type' && !isChartPlotField(name),
  );
  const profiles: Record<string, unknown> = {};
  const anyOf = chartPlotContracts().flatMap(([type, plot]) => {
    if (
      entry.props['type']?.values?.includes(type) !== true ||
      !Object.keys(plot.required).every((name) => Object.hasOwn(entry.props, name))
    ) {
      return [];
    }
    const properties: Record<string, unknown> = { type: { const: type } };
    for (const [name, profile] of Object.entries({ ...plot.required, ...plot.optional })) {
      if (!Object.hasOwn(entry.props, name)) continue;
      profiles[profile] ??=
        profile === 'chart-data' || profile === 'chart-statuses'
          ? structuredPropSchema(profile, false)
          : chartPlotProfile(profile);
      properties[name] = { $ref: `#/$defs/ki-chart/properties/props/$defs/${profile}` };
    }
    return [{ properties, required: ['type', ...Object.keys(plot.required)] }];
  });
  const required = common
    .filter(([, constraint]) => constraint.required === true)
    .map(([name]) => name);
  if (anyOf.length === 0) return { not: {} };
  return {
    type: 'object',
    properties: Object.fromEntries(
      common.map(([name, constraint]) => [name, propSchema(constraint, false)]),
    ),
    required: required.length > 0 ? required : undefined,
    anyOf,
    unevaluatedProperties: false,
    $defs: profiles,
  };
}

function componentShapeBranch(tag: string, entry: CatalogEntry): Record<string, unknown> {
  const events = Object.keys(entry.events);
  const slots = Object.keys(entry.slots);
  const props = Object.values(entry.props);
  const native = NATIVE_PRIMITIVE_TAGS.includes(tag);
  return {
    properties: {
      component: { const: tag },
      props: props.length === 0 ? false : undefined,
      slots: slots.length === 0 ? false : { propertyNames: { enum: slots } },
      action: native
        ? false
        : events.length === 0
          ? { type: 'string' }
          : { propertyNames: { enum: events } },
      collect: native ? false : undefined,
    },
    required:
      tag === 'ki-chart' || props.some(({ required }) => required === true) ? ['props'] : undefined,
  };
}

function compactSchema(
  catalog: Catalog,
  options: DerivationOptions,
  component?: string,
): Derivation<Record<string, unknown>> {
  if ((options.target ?? 'draft-2020-12') !== 'draft-2020-12') {
    return invalidOption('options.target', 'compact schemas require the draft-2020-12 target');
  }
  const resolved = resolveEntries(catalog, options);
  if (!resolved.ok) return resolved;
  const entries = resolved.artifact;
  if (component !== undefined && !entries.some(([tag]) => tag === component)) {
    return failure([
      {
        code: 'unknown-component',
        message: 'the requested component is outside the announced catalog',
        path: 'component',
        value: component,
      },
    ]);
  }

  const name = actionName(false);
  const branches = entries.map(([tag]) => ({ $ref: `#/$defs/${tag}` }));
  const nodeSchemas: Record<string, unknown>[] = [
    {
      ...closedObject(
        {
          component: { type: 'string' },
          id: { $ref: '#/$defs/node-id' },
          props: { type: 'object' },
          slots: {
            additionalProperties: { items: { $ref: '#/$defs/child' }, type: 'array' },
            type: 'object',
          },
          action: {
            anyOf: [name, { additionalProperties: name, minProperties: 1, type: 'object' }],
          },
          collect: {
            additionalProperties: { $ref: '#/$defs/node-id' },
            maxProperties: COLLECT_MAX_ENTRIES,
            type: 'object',
          },
        },
        ['component'],
      ),
      anyOf: branches,
    },
  ];
  const definitions: Record<string, unknown> = {
    child: { anyOf: [{ type: 'string' }, { $ref: '#/$defs/node' }] },
    node: { anyOf: nodeSchemas },
    'node-id': NODE_ID,
  };
  for (const [tag, entry] of entries) {
    definitions[tag] =
      tag === component
        ? componentBranch(tag, entry, false, [], sharedChartProps)
        : componentShapeBranch(tag, entry);
  }
  for (const block of options.closedTree === true ? [] : emissionBlocks(entries, options.icons)) {
    const name = `block:${block.id}`;
    definitions[name] = {
      properties: { block: { const: block.id }, id: { $ref: '#/$defs/node-id' } },
      required: ['block'],
      type: 'object',
    };
    nodeSchemas.push({ $ref: `#/$defs/${name}` });
  }
  const artifact = schemaDocument(
    catalog,
    'draft-2020-12',
    pruneUndefined(definitions) as Record<string, unknown>,
  );
  if (component !== undefined) {
    artifact['$id'] = `${String(artifact['$id'])}/${component}`;
    const properties = artifact['properties'] as Record<string, unknown>;
    properties['root'] = { $ref: `#/$defs/${component}` };
  }
  return success(artifact);
}

/**
 * Derives a compact draft 2020-12 UI-spec schema for a tool announcement.
 * Component membership, node fields, slots and bindings retain their shape.
 * Detailed prop constraints are available through uiSpecComponentJsonSchema.
 */
export function uiSpecCompactJsonSchema(
  catalog: Catalog,
  options: DerivationOptions = {},
): Derivation<Record<string, unknown>> {
  return compactSchema(catalog, options);
}

/**
 * Derives a standalone draft 2020-12 UI-spec schema rooted at one announced
 * component, with its full prop contract. Other components keep their
 * compact branches so the selected component can contain them.
 */
export function uiSpecComponentJsonSchema(
  catalog: Catalog,
  component: string,
  options: DerivationOptions = {},
): Derivation<Record<string, unknown>> {
  if (!isNonblank(component)) {
    return invalidOption('component', 'the requested component must be a nonblank tag');
  }
  return compactSchema(catalog, options, component);
}
