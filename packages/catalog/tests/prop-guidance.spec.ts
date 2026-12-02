import { describe, expect, it } from 'vitest';
import { type Catalog, catalogData, getCatalogEntry, renderUiSpec } from '../src/index.js';

describe('catalog guidance compatibility', () => {
  it('renders a native entry copied by a host before guidance bindings were added', () => {
    const original = getCatalogEntry('img');
    if (original === undefined) throw new Error('Missing native image contract');
    const img = { ...original };
    delete img.propGuidance;
    const catalog: Catalog = {
      catalogSchemaVersion: catalogData.catalogSchemaVersion,
      components: { img },
    };
    expect(
      renderUiSpec(
        {
          root: { component: 'img', props: { alt: 'Mountains', src: '/mountains.webp' } },
          version: 1,
        },
        { catalog, surface: document.createElement('div') },
      ),
    ).toEqual({ diagnostics: [], ok: true });
  });
});
