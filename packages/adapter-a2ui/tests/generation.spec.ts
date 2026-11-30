// @spec:263-kimen-a2ui-catalog
// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Catalog, catalogData } from '@kimen/catalog';
import { expect, it } from 'vitest';

import { kimenWireField, kimenWireName } from '../src/kimen-wire.js';

interface ComponentSchema {
  readonly required: readonly string[];
  readonly unevaluatedProperties?: boolean;
  readonly properties: {
    readonly props: {
      readonly properties: Readonly<Record<string, { readonly anyOf?: readonly unknown[] }>>;
      readonly required?: readonly string[];
    };
    readonly slots: { readonly properties: Readonly<Record<string, unknown>> };
    readonly events?: { readonly properties: Readonly<Record<string, unknown>> };
    readonly action?: unknown;
  };
}

it('S1 regenerates both dialects byte for byte with every neutral component and contract', () => {
  const temp = mkdtempSync(join(tmpdir(), 'kimen-a2ui-catalog-'));
  const root = new URL('../', import.meta.url);
  const generate = fileURLToPath(new URL('scripts/generate-a2ui-catalog.mjs', root));
  const names = ['v1.json', 'v1-v0.9.1.json'];
  try {
    execFileSync(process.execPath, [generate, temp]);
    const initial = names.map((name) => readFileSync(join(temp, name), 'utf8'));
    execFileSync(process.execPath, [generate, temp]);
    for (const [index, name] of names.entries()) {
      const output = readFileSync(join(temp, name), 'utf8');
      expect(output).toBe(initial[index]);
      expect(output).toBe(readFileSync(new URL(`generated/${name}`, root), 'utf8'));
      const document = JSON.parse(output) as {
        components?: Record<string, ComponentSchema>;
        $defs: Record<string, ComponentSchema>;
      };
      const catalog: Catalog = catalogData;
      const modern = name === 'v1.json';
      const definitions = modern ? document.components : document.$defs;
      const wire = Object.keys(catalog.components).map(kimenWireName);
      expect(new Set(wire).size).toBe(wire.length);
      expect(
        Object.keys(definitions ?? {})
          .filter((key) => wire.includes(key))
          .sort(),
      ).toEqual(wire.sort());
      for (const [tag, entry] of Object.entries(catalog.components)) {
        const schema = definitions?.[kimenWireName(tag)];
        if (schema === undefined) throw new Error(`missing ${tag} schema`);
        expect(schema.unevaluatedProperties).toBe(modern ? undefined : false);
        expect(schema.required.includes('id')).toBe(!modern);
        expect(Object.keys(schema.properties.props.properties)).toEqual(
          Object.keys(entry.props).sort().map(kimenWireField),
        );
        const required = Object.keys(entry.props)
          .filter((key) => entry.props[key]?.required)
          .sort();
        expect(schema.properties.props.required ?? []).toEqual(required.map(kimenWireField));
        expect(schema.required.includes('props')).toBe(required.length !== 0);
        expect(Object.keys(schema.properties.slots.properties)).toEqual(
          Object.keys(entry.slots).sort().map(kimenWireField),
        );
        expect(Object.keys(schema.properties.events?.properties ?? {})).toEqual(
          Object.keys(entry.events).sort().map(kimenWireField),
        );
        expect(schema.properties.action !== undefined).toBe(
          entry.activationEvent !== undefined || Object.keys(entry.events).length === 1,
        );
        for (const [prop, constraint] of Object.entries(entry.props)) {
          if (constraint.type === 'enum') {
            expect(
              schema.properties.props.properties[kimenWireField(prop)]?.anyOf?.[0],
            ).toMatchObject({
              enum: [...(constraint.values ?? []), ...(constraint.deprecatedValues ?? [])],
            });
          }
        }
      }
    }
  } finally {
    rmSync(temp, { force: true, recursive: true });
  }
});
