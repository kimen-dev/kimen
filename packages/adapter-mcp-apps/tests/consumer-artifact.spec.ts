// @spec:312-consumer-mcp-apps-catalog
import { catalogData, createCatalog } from '@kimen/catalog';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { createKimenSurfaceArtifact, readKimenSurfaceArtifact } from '../src/surface-artifact.js';
import { defineKimenSurface, type KimenSurface } from '../src/surface.js';

const tag = 'example-status';
const entry = {
  description: 'Shows order status.',
  events: {},
  props: { destination: { description: 'Delivery information.', format: 'url', type: 'string' } },
  slots: { '': 'Status text.' },
  tag,
  whenNotToUse: 'Keep essential instructions visible.',
  whenToUse: 'Show the status for one order.',
} as const;
const created = createCatalog({ components: { [tag]: entry } });
if (!created.ok) throw new Error(JSON.stringify(created.issues));

const options = {
  allowedUrlOrigins: ['https://docs.example'],
  catalog: created.catalog,
  closedTree: true,
  icons: [],
  script: '/* Prebuilt view fixture. */',
  style: 'example-status { display: block; }',
};

describe('prebuilt MCP Apps artifact', () => {
  it('S1 and S2 exposes the document catalog and keeps its policy across a file round trip', () => {
    const artifact = createKimenSurfaceArtifact(options);
    const surface = defineKimenSurface({ artifact: readKimenSurfaceArtifact(artifact.document) });
    expect(Object.keys(surface.catalog.components)).toEqual([tag]);
    expect(surface.policy).toEqual({
      closedTree: true,
      allowedUrlOrigins: ['https://docs.example'],
    });
    expect(surface.validate({ root: { component: tag }, version: 1 }).ok).toBe(true);
    expect(surface.validate({ root: { component: 'ki-badge' }, version: 1 }).ok).toBe(false);
    expect(
      surface.validate({
        root: { component: tag, props: { destination: 'https://outside.example/order' } },
        version: 1,
      }).diagnostics,
    ).toContainEqual(expect.objectContaining({ rule: 'url-origin' }));
  });

  it('S5 binds the content, catalog, icons and policy to a stable offline URI', () => {
    const artifact = createKimenSurfaceArtifact(options);
    const original = defineKimenSurface({ artifact, name: 'orders' });
    expect(original.resource.uri).toMatch(/^ui:\/\/kimen\/orders\/[a-f0-9]{64}$/u);
    expect(original.toolMeta.ui.resourceUri).toBe(original.resource.uri);
    expect(original.actionTool._meta.ui.resourceUri).toBe(original.resource.uri);
    expect(original.resource._meta.ui.csp).toEqual({ connectDomains: [], resourceDomains: [] });
    expect(original.resource.text).toContain("default-src 'none'; script-src 'sha256-");
    expect(original.resource.text).toContain("form-action 'none'");
    expect(
      defineKimenSurface({ artifact: createKimenSurfaceArtifact(options), name: 'orders' })
        .resource,
    ).toEqual(original.resource);
    for (const change of [
      { allowedUrlOrigins: [] },
      { closedTree: false },
      { icons: ['circle-check'] },
      { style: 'example-status { display: inline; }' },
      { script: '/* Updated view fixture. */' },
      {
        catalog: {
          ...options.catalog,
          components: { [tag]: { ...entry, description: 'Current order status.' } },
        },
      },
    ]) {
      const updated = defineKimenSurface({
        artifact: createKimenSurfaceArtifact({ ...options, ...change }),
        name: 'orders',
      });
      expect(updated.resource.uri).not.toBe(original.resource.uri);
    }
    expect(() =>
      readKimenSurfaceArtifact(artifact.document.replace('display: block', 'display: inline')),
    ).toThrow(/artifact/i);
    expect(() =>
      readKimenSurfaceArtifact(
        artifact.document.replace(/"format":1/u, '"format":1,"adapterVersion":"0.0.0"'),
      ),
    ).toThrow(/version/i);
    expect(() => defineKimenSurface({ artifact: { ...artifact } })).toThrow(/artifact/i);
    expect(() => createKimenSurfaceArtifact({ ...options, style: '</style>' })).toThrow(/style/);
  });

  it.each([
    {
      key: 'example',
      prop: 'label',
      constraint: { description: 'Label', type: 'string' as const },
    },
    { key: tag, prop: 'onclick', constraint: { description: 'Label', type: 'string' as const } },
    {
      key: tag,
      prop: 'label',
      constraint: { description: 'Label', type: 'enum' as const, values: [] },
    },
  ])('S6 rejects the malformed consumer entry $key at build time', ({ key, prop, constraint }) => {
    const badCatalog = {
      ...options.catalog,
      components: { [key]: { ...entry, tag: key, props: { [prop]: constraint } } },
    };
    expect(() => createKimenSurfaceArtifact({ ...options, catalog: badCatalog })).toThrow(key);
  });

  it('S6 applies the same registration checks when loading a saved artifact', () => {
    const html = createKimenSurfaceArtifact(options).document;
    const malformed = html.replaceAll(tag, 'example');
    // Change only inert manifest data. CSP still hashes the original stylesheet.
    const withInvalidTag = malformed.replace('example { display', 'example-status { display');
    expect(() => readKimenSurfaceArtifact(withInvalidTag)).toThrow(/example/);
  });

  it('S5 prevents a resource or its metadata from changing after declaration', () => {
    const artifact = createKimenSurfaceArtifact(options);
    const { resource, toolMeta } = defineKimenSurface({ artifact, name: 'orders' });
    expect(Reflect.set(resource, 'text', '<html>Other document</html>')).toBe(false);
    expect(Reflect.set(resource, 'uri', 'ui://kimen/other')).toBe(false);
    expect(Reflect.set(resource._meta, 'ui', {})).toBe(false);
    expect(Reflect.set(resource._meta.ui, 'csp', {})).toBe(false);
    expect(resource.text).toBe(artifact.document);
    expect(resource.uri).toBe(toolMeta.ui.resourceUri);
  });

  it('S6 accepts canonical built-ins and rejects modified or unknown reserved tags', () => {
    const extended = createCatalog({ components: { [tag]: entry } }, { extend: catalogData });
    if (!extended.ok) throw new Error(JSON.stringify(extended.issues));
    const surface = defineKimenSurface({
      artifact: createKimenSurfaceArtifact({ ...options, catalog: extended.catalog }),
    });
    expect(surface.validate({ root: { component: 'ki-badge' }, version: 1 }).ok).toBe(true);
    const rewritten = {
      ...options.catalog,
      components: {
        ...options.catalog.components,
        'ki-badge': { ...catalogData.components['ki-badge'], events: { changed: 'New event.' } },
      },
    };
    expect(() => createKimenSurfaceArtifact({ ...options, catalog: rewritten })).toThrow(
      /ki-badge/,
    );
  });
});

it('keeps the previous structural surface type while exposing preparation on the factory result', () => {
  const { prepare, ...originalMembers } = defineKimenSurface();
  expectTypeOf(originalMembers).toExtend<KimenSurface>();
  expect(prepare({ version: 1, root: { component: 'ki-badge' } }).ok).toBe(true);
});
