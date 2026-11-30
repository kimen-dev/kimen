// @spec:263-kimen-a2ui-catalog
// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Catalog, catalogData } from '@kimen/catalog';
import { expect, it } from 'vitest';

interface ComponentSchema {
  readonly required: readonly string[];
  readonly unevaluatedProperties: boolean;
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
        components: Record<string, unknown>;
        $defs: Record<string, ComponentSchema>;
      };
      const catalog: Catalog = catalogData;
      expect(Object.keys(document.components)).toEqual(Object.keys(catalog.components).sort());
      for (const [tag, entry] of Object.entries(catalog.components)) {
        const schema = document.$defs[tag];
        if (schema === undefined) throw new Error(`missing ${tag} schema`);
        expect(schema.unevaluatedProperties).toBe(false);
        expect(Object.keys(schema.properties.props.properties)).toEqual(
          Object.keys(entry.props).sort(),
        );
        const required = Object.keys(entry.props)
          .filter((key) => entry.props[key]?.required)
          .sort();
        expect(schema.properties.props.required ?? []).toEqual(required);
        expect(schema.required.includes('props')).toBe(required.length !== 0);
        expect(Object.keys(schema.properties.slots.properties)).toEqual(
          Object.keys(entry.slots).sort(),
        );
        expect(Object.keys(schema.properties.events?.properties ?? {})).toEqual(
          Object.keys(entry.events).sort(),
        );
        expect(schema.properties.action !== undefined).toBe(
          entry.activationEvent !== undefined || Object.keys(entry.events).length === 1,
        );
        for (const [prop, constraint] of Object.entries(entry.props)) {
          if (constraint.type === 'enum') {
            expect(schema.properties.props.properties[prop]?.anyOf?.[0]).toMatchObject({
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
