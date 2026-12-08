// @spec:301-catalog-host-options
import { createHash } from 'node:crypto';
import type { Catalog } from '@kimen/catalog';
import { catalogData, createCatalog } from '@kimen/catalog';
import { describe, expect, it } from 'vitest';
import { catalogPrompt } from '../src/index.js';
import { catalogPrompt as propAwarePrompt, restrictCatalog } from '../src/prop-aware-prompt.js';
import { withFixtureElementsVersion } from './elements-version-fixture.js';

function filteredCard(): Catalog {
  const catalog = structuredClone(catalogData);
  const props: Record<string, unknown> = catalog.components['ki-card'].props;
  delete props['href'];
  return restrictCatalog(catalog, catalog.components);
}

describe('host guidance', () => {
  it('S1 drops card navigation prose when href is removed', () => {
    const options = { components: ['ki-card'], guidance: 'available-props' } as const;
    const prompt = propAwarePrompt(filteredCard(), options);
    expect(prompt.ok && prompt.artifact).not.toMatch(/\bhref\b|native anchor/u);
    expect(prompt.ok && prompt.artifact).toContain('group related media');
    expect(prompt.ok && prompt.artifact).toContain('`interactive`');
    expect(propAwarePrompt(catalogData, options).ok).toBe(true);
  });

  it('S1 binds the icon name and drops unreviewed edits to unrelated sentences', () => {
    const catalog = filteredCard();
    const card = catalog.components['ki-card'];
    const icon = catalog.components['ki-icon'];
    const iconProps = Object.fromEntries(
      Object.entries(icon.props).filter(([name]) => name !== 'name'),
    );
    const customized: Catalog = {
      ...catalog,
      components: {
        ...catalog.components,
        'ki-card': { ...card, whenToUse: `${card.whenToUse} Show related details together.` },
        'ki-icon': { ...icon, props: iconProps },
      },
    };
    for (const verbosity of [undefined, 'compact'] as const) {
      const result = propAwarePrompt(customized, {
        components: ['ki-card', 'ki-icon'],
        guidance: 'available-props',
        verbosity,
      });
      const prompt = result.ok && result.artifact;
      expect(prompt).not.toMatch(/\bhref\b|by name/u);
      expect(prompt).not.toContain('Show related details together.');
    }
    const original = propAwarePrompt(catalogData, {
      components: ['ki-icon'],
      guidance: 'available-props',
    });
    expect(original.ok && original.artifact).toContain('by name');
  });

  it('S1 binds comparative link guidance to each referenced prop', () => {
    const options = {
      components: ['ki-breadcrumb-item', 'ki-card', 'ki-source'],
      guidance: 'available-props',
    } as const;
    const complete = propAwarePrompt(catalogData, options);
    expect(complete.ok && complete.artifact).toContain(
      'A nonblank href takes precedence over interactive.',
    );
    expect(complete.ok && complete.artifact).toContain(
      'destination take precedence over the title and href on ki-source.',
    );
    const components = Object.fromEntries(
      options.components.map((tag) => {
        const entry = catalogData.components[tag];
        const props = Object.fromEntries(
          Object.entries(entry.props).filter(([name]) => name !== 'href'),
        );
        return [tag, { ...entry, props }];
      }),
    );
    const reduced = propAwarePrompt(restrictCatalog(catalogData, components), options);
    expect(reduced.ok && reduced.artifact).not.toMatch(/\bhref\b/u);
  });

  it.each([
    ['ki-audio', 'title', /Provide a title/iu],
    ['ki-audio', 'transcript-href', /equivalent text transcript URL/iu],
    ['ki-button-group', 'size', /group.{0,30}size/isu],
  ] as const)('S1 removes natural-language guidance when %s loses %s', (tag, name, reference) => {
    const entry = catalogData.components[tag];
    const props = Object.fromEntries(
      Object.entries(entry.props).filter(([candidate]) => candidate !== name),
    );
    const catalog = restrictCatalog(catalogData, { [tag]: { ...entry, props } });
    for (const verbosity of [undefined, 'compact'] as const) {
      const result = propAwarePrompt(catalog, { guidance: 'available-props', verbosity });
      expect(result.ok && result.artifact).not.toMatch(reference);
    }
  });

  it('S1 filters a registered consumer entry using its original prop vocabulary', () => {
    const registration = createCatalog(
      {
        components: {
          'demo-link': {
            tag: 'demo-link',
            description: 'Shows destination details. Add supporting copy.',
            whenToUse: 'Set `href` to navigate. Keep the summary short.',
            whenNotToUse: 'Use another component for a multi-step workflow.',
            props: { href: { type: 'string', description: 'Destination URL.', format: 'url' } },
            slots: {},
            events: {},
            propGuidance: [{ field: 'whenToUse', text: 'Keep the summary short.', props: [] }],
          },
        },
      },
      { extend: catalogData },
    );
    if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
    const entry = registration.catalog.components['demo-link'];
    const catalog = {
      ...registration.catalog,
      restricted: true as const,
      components: { 'demo-link': { ...entry, props: {} } },
    };
    for (const verbosity of [undefined, 'compact'] as const) {
      const result = propAwarePrompt(catalog, { guidance: 'available-props', verbosity });
      expect(result.ok && result.artifact).not.toMatch(/`href`|Shows destination details/iu);
      expect(result.ok && result.artifact).toContain('Keep the summary short.');
    }
  });

  it('S1 skips action guidance that depends on a removed prop', () => {
    const entry = catalogData.components['ki-chip'];
    const props = Object.fromEntries(
      Object.entries(entry.props).filter(([name]) => name !== 'removable'),
    );
    const catalog = restrictCatalog(catalogData, { 'ki-chip': { ...entry, props } });
    const result = propAwarePrompt(catalog, { guidance: 'available-props', verbosity: 'compact' });
    expect(result.ok && result.artifact).not.toMatch(/\bremovable\b/u);
    expect(result.ok && result.artifact).toContain(
      '{"<event>": "<action>"} fires each listed event',
    );
  });

  it('S1 derives collection guidance from the offered field props', () => {
    const options = { components: ['ki-checkbox'], guidance: 'available-props' } as const;
    const result = propAwarePrompt(catalogData, options);
    const collection =
      result.ok && result.artifact.split('\n').find((line) => line.startsWith('- "collect"'));
    expect(collection).toContain('`checked`');
    expect(collection).not.toMatch(/["`](?:selected|value)["`]/u);
    const withoutFields = propAwarePrompt(filteredCard(), { ...options, components: ['ki-card'] });
    expect(withoutFields.ok && withoutFields.artifact).not.toContain('- "collect"');
  });

  it('preserves the full and compact default prompt bytes', () => {
    for (const [result, hash] of [
      [
        catalogPrompt(catalogData),
        '2b1beb22123bfc97dd9c733a03999b12fa342cb648d87719f1af92c8fab9931b',
      ],
      [
        catalogPrompt(catalogData, { verbosity: 'compact' }),
        'edc58224cac16c52e45b0824ff50fd94ae6bcc425784282ce13f6eb4859eca22',
      ],
    ] as const) {
      expect(
        result.ok &&
          createHash('sha256')
            .update(withFixtureElementsVersion(result.artifact, '.\n'))
            .digest('hex'),
      ).toBe(hash);
    }
  });
});
