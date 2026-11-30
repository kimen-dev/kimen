import { type BlockDescription, getBlock, listBlocks } from '@kimen/catalog';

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

/** Lowers closed block objects to the same all-required nullable convention as component nodes. */
export function strictBlockSchema(
  schema: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const { oneOf, anyOf, properties, required, items, ...rest } = { ...schema };
  // This provider's string subset uses pattern. The runtime still checks the length cap.
  delete rest['maxLength'];
  delete rest['minLength'];
  if (Array.isArray(oneOf) || Array.isArray(anyOf)) {
    const variants: unknown[] = Array.isArray(oneOf) ? oneOf : Array.isArray(anyOf) ? anyOf : [];
    return { ...rest, anyOf: variants.filter(isRecord).map(strictBlockSchema) };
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
          const lowered = strictBlockSchema(value);
          return [name, needed.includes(name) ? lowered : { anyOf: [lowered, { type: 'null' }] }];
        }),
      ),
      required: members.map(([name]) => name),
    };
  }
  return isRecord(items) ? { ...rest, items: strictBlockSchema(items) } : rest;
}

/** Removes null placeholders for known optional fields only. Other input remains for validation. */
export function normalizeBlock(value: Record<string, unknown>): unknown {
  const id = value['block'];
  const schema = typeof id === 'string' ? getBlock(id)?.slotSchema : undefined;
  if (schema === undefined) return value;
  return normalizeMembers(value, schema);
}

function normalizeMembers(value: unknown, schema: Readonly<Record<string, unknown>>): unknown {
  const variants = schema['oneOf'] ?? schema['anyOf'];
  if (Array.isArray(variants) && isRecord(value)) {
    const match = (variants as unknown[]).find(
      (candidate) =>
        isRecord(candidate) &&
        isRecord(candidate['properties']) &&
        Object.entries(candidate['properties']).some(
          ([name, property]) =>
            isRecord(property) &&
            Object.hasOwn(property, 'const') &&
            property['const'] === value[name],
        ),
    );
    return isRecord(match) ? normalizeMembers(value, match) : value;
  }
  const items = schema['items'];
  if (Array.isArray(value) && isRecord(items)) {
    return (value as unknown[]).map((child) => normalizeMembers(child, items));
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
        : [[name, normalizeMembers(child, property)]];
    }),
  );
}
