import { type BlockDescription, getBlock, listBlocks, VALIDATION_MAX_BYTES } from '@kimen/catalog';

import { isRecord, type ResolvedEntry } from './issues.js';

/** The patterns the selected component and icon vocabulary can paint. */
export function emissionBlocks(
  entries: readonly ResolvedEntry[],
  icons: readonly string[] | undefined,
): BlockDescription[] {
  const tags = new Set(entries.map(([tag]) => tag));
  return listBlocks().flatMap((block) => {
    if (
      !block.components.every((tag) => tags.has(tag)) ||
      (icons !== undefined && !block.icons.every((icon) => icons.includes(icon)))
    )
      return [];
    const contract = getBlock(block.id);
    return contract === undefined ? [] : [contract];
  });
}

// These arrays would exceed the strict provider's ten-level schema limit.
// Keep their draft schema as authoring guidance and decode them before validation.
const deepBlockArrays = new Set([
  '.sections.fields.options',
  '.sections.fields.value',
  '.artifact.chart.data.rows',
]);

function isDeepBlockArray(schema: Readonly<Record<string, unknown>>, path: string): boolean {
  return schema['type'] === 'array' && deepBlockArrays.has(path);
}

/** Lowers closed block objects to the same all-required nullable convention as component nodes. */
export function strictBlockSchema(
  schema: Readonly<Record<string, unknown>>,
  path = '',
): Record<string, unknown> {
  // Strict tools cannot declare record keys that come from an authored schema.
  // Decode the JSON record during emission normalization, before catalog validation.
  if (isRecord(schema['additionalProperties'])) {
    return {
      type: 'string',
      pattern: '\\S',
      description: 'JSON-encoded record. Use the keys and value schema from the block contract.',
    };
  }
  if (isDeepBlockArray(schema, path)) {
    return {
      type: 'string',
      pattern: '\\S',
      description: `JSON-encoded array matching this schema: ${JSON.stringify(schema)}`,
    };
  }
  const { oneOf, anyOf, properties, required, items, ...rest } = { ...schema };
  // This provider's string subset uses pattern. The runtime still checks the length cap.
  delete rest['maxLength'];
  delete rest['minLength'];
  // Strict output has no contains vocabulary. Pricing preflight still
  // enforces exactly one recommendation after normalizing nulls.
  delete rest['contains'];
  delete rest['maxContains'];
  delete rest['minContains'];
  if (Array.isArray(oneOf) || Array.isArray(anyOf)) {
    const variants: unknown[] = Array.isArray(oneOf) ? oneOf : Array.isArray(anyOf) ? anyOf : [];
    return {
      ...rest,
      anyOf: variants.filter(isRecord).map((variant) => strictBlockSchema(variant, path)),
    };
  }
  if (isRecord(properties)) {
    const members = Object.entries(properties).filter(
      (entry): entry is [string, Record<string, unknown>] => isRecord(entry[1]),
    );
    const needed = Array.isArray(required) ? required : [];
    return {
      ...rest,
      properties: Object.fromEntries(
        members.map(([name, value]) => {
          const lowered = strictBlockSchema(value, `${path}.${name}`);
          return [name, needed.includes(name) ? lowered : { anyOf: [lowered, { type: 'null' }] }];
        }),
      ),
      required: members.map(([name]) => name),
    };
  }
  return isRecord(items) ? { ...rest, items: strictBlockSchema(items, path) } : rest;
}

/** Decodes strict JSON fields and removes known optional placeholders before validation. */
export function normalizeBlock(value: Record<string, unknown>): unknown {
  const id = value['block'];
  const schema = typeof id === 'string' ? getBlock(id)?.slotSchema : undefined;
  if (schema === undefined) return value;
  return normalizeMembers(value, schema);
}

function normalizeMembers(
  value: unknown,
  schema: Readonly<Record<string, unknown>>,
  path = '',
): unknown {
  if (
    typeof value === 'string' &&
    (isRecord(schema['additionalProperties']) || isDeepBlockArray(schema, path))
  ) {
    if (value.length > VALIDATION_MAX_BYTES) return value;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  }
  const variants = schema['oneOf'] ?? schema['anyOf'];
  if (Array.isArray(variants) && isRecord(value)) {
    const match = (variants as unknown[]).find((candidate) => {
      if (!isRecord(candidate) || !isRecord(candidate['properties'])) return false;
      const discriminants = Object.entries(candidate['properties']).filter(
        ([, property]) => isRecord(property) && Object.hasOwn(property, 'const'),
      );
      if (discriminants.length > 0) {
        return discriminants.every(
          ([name, property]) => isRecord(property) && property['const'] === value[name],
        );
      }
      const required: unknown[] = Array.isArray(candidate['required']) ? candidate['required'] : [];
      const properties = candidate['properties'];
      return (
        required.every((name) => typeof name === 'string' && Object.hasOwn(value, name)) &&
        Object.keys(value).every((name) => Object.hasOwn(properties, name))
      );
    });
    return isRecord(match) ? normalizeMembers(value, match, path) : value;
  }
  const items = schema['items'];
  if (Array.isArray(value) && isRecord(items)) {
    return (value as unknown[]).map((child) => normalizeMembers(child, items, path));
  }
  const properties = schema['properties'];
  if (!isRecord(value) || !isRecord(properties)) return value;
  const required = Array.isArray(schema['required']) ? schema['required'] : [];
  return Object.fromEntries(
    Object.entries(value).flatMap(([name, child]) => {
      const property = Object.hasOwn(properties, name) ? properties[name] : undefined;
      if (!isRecord(property)) return [[name, child]];
      return child === null && !required.includes(name)
        ? []
        : [[name, normalizeMembers(child, property, `${path}.${name}`)]];
    }),
  );
}

// Keep the full discovery examples in the block catalog. These small, valid
// prompt examples teach the authoring shape without spending context on copy.
export function promptBlockExample(block: BlockDescription): string {
  switch (block.id) {
    case 'pricing':
      return JSON.stringify({
        version: 1,
        actions: ['period', 'free', 'pro', 'team'],
        root: {
          block: 'pricing',
          id: 'plans',
          title: 'Plans',
          billing: 'month',
          period: { action: 'period', label: 'Billing', month: 'Monthly', year: 'Yearly' },
          plans: [
            {
              name: 'Free',
              price: '€0',
              per: 'forever',
              description: 'One app',
              action: 'free',
              actionLabel: 'Start free',
            },
            {
              name: 'Pro',
              price: '€9',
              per: 'a month',
              description: 'Ten apps',
              recommendation: 'Most popular',
              action: 'pro',
              actionLabel: 'Choose Pro',
            },
            {
              name: 'Team',
              price: '€19',
              per: 'a month',
              description: 'Shared apps',
              action: 'team',
              actionLabel: 'Choose Team',
            },
          ],
          compare: {
            source: 'plans.features',
            title: 'Features',
            featureLabel: 'Feature',
            includedLabel: 'Included',
            absentLabel: 'Absent',
            rows: [{ feature: 'Sharing', values: [false, false, true] }],
          },
        },
      });
    case 'settings':
      return JSON.stringify({
        version: 1,
        actions: ['open', 'back', 'save'],
        root: {
          block: 'settings',
          id: 'settings',
          title: 'Settings',
          navLabel: 'Settings groups',
          groups: [{ key: 'team', label: 'Team', icon: 'users' }],
          current: 'team',
          navigate: 'open',
          view: 'group',
          back: { action: 'back', label: 'All settings' },
          cards: [
            {
              key: 'team',
              heading: 'Team',
              save: { action: 'save', label: 'Save' },
              fields: [{ key: 'team-name', type: 'text', label: 'Name', value: 'Studio' }],
            },
          ],
        },
      });
    default:
      return JSON.stringify(block.example);
  }
}
