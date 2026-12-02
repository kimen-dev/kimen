// @spec:301-catalog-host-options
import { createHash } from 'node:crypto';
import type { Catalog } from '@kimen/catalog';
import { catalogData, createCatalog } from '@kimen/catalog';
import { describe, expect, it } from 'vitest';
import { catalogPrompt } from '../src/index.js';
import { catalogPrompt as propAwarePrompt } from '../src/prop-aware-prompt.js';

function filteredCard(): Catalog {
  const catalog = structuredClone(catalogData);
  const props: Record<string, unknown> = catalog.components['ki-card'].props;
  delete props['href'];
  return catalog;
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

  it('S1 binds the icon name and preserves edits to unrelated sentences', () => {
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
      expect(prompt).toContain('Show related details together.');
    }
    const original = propAwarePrompt(catalogData, {
      components: ['ki-icon'],
      guidance: 'available-props',
    });
    expect(original.ok && original.artifact).toContain('by `name`');
  });

  it('S1 binds comparative link guidance to each referenced prop', () => {
    const options = {
      components: ['ki-breadcrumb-item', 'ki-card', 'ki-source'],
      guidance: 'available-props',
    } as const;
    const complete = propAwarePrompt(catalogData, options);
    expect(complete.ok && complete.artifact).toContain(
      'A nonblank `href` takes precedence over `interactive`.',
    );
    expect(complete.ok && complete.artifact).toContain(
      'destination take precedence over the `title` and `href` on ki-source.',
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
    const reduced = propAwarePrompt({ ...catalogData, components }, options);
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
    const catalog: Catalog = { ...catalogData, components: { [tag]: { ...entry, props } } };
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
          },
        },
      },
      { extend: catalogData },
    );
    if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
    const entry = registration.catalog.components['demo-link'];
    const catalog = {
      ...registration.catalog,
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
    const catalog: Catalog = { ...catalogData, components: { 'ki-chip': { ...entry, props } } };
    const result = propAwarePrompt(catalog, { guidance: 'available-props', verbosity: 'compact' });
    expect(result.ok && result.artifact).not.toMatch(/\bremovable\b/u);
    expect(result.ok && result.artifact).toContain('map each event that should act');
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

  it('preserves the full, compact and filtered legacy prompt bytes', () => {
    for (const [result, hash] of [
      [
        catalogPrompt(catalogData),
        '2e943b9a70a6d8c3769ac896bd5f6337464157d2de208cc68b479dbf77c493df',
      ],
      [
        catalogPrompt(catalogData, { verbosity: 'compact' }),
        'd894f99651fb3f977c175a0ba5680b68bf5330c02bfc2f0eef4e7b8116a3e9b4',
      ],
      [
        catalogPrompt(filteredCard(), { components: ['ki-card'] }),
        'dd931389ee078a26e6bb2f5b165df197e0eb834db4c549c96013dedb882293de',
      ],
    ] as const) {
      expect(result.ok && createHash('sha256').update(result.artifact).digest('hex')).toBe(hash);
    }
  });
});

const reviewedSynonyms: Readonly<Record<string, readonly string[]>> = {
  href: ['link', 'URL', 'destination', 'navigate', 'navigation', 'navigating'],
  src: ['source', 'URL'],
};

function proseLeak(text: string, name: string): string | undefined {
  const component = text.split('## Components')[1]?.split('## Example (valid)')[0] ?? '';
  const prose = component
    .split('\n')
    .map((line) => {
      if (/^(?:###|-(?: Props:| Slots:| Events \())/u.test(line)) return '';
      const property = /^ {2}- `[^`]+`(?: .+)?/u.test(line);
      if (property) return line.split(' — ').slice(1).join(' — ').split(' (default:')[0] ?? '';
      return line.replace(/^- (?:Use when|Avoid when): /u, '');
    })
    .join('\n')
    .replaceAll(/ \(default: .*\)$/gmu, '')
    .replaceAll(/([A-Z]+)([A-Z][a-z])/gu, '$1 $2')
    .replaceAll(/([a-z0-9])([A-Z])/gu, '$1 $2');
  const parts = name.split('-');
  const words = [...parts, ...parts.flatMap((part) => reviewedSynonyms[part] ?? [])];
  const forms = words.flatMap((word) => [
    word,
    `${word}s`,
    `${word}es`,
    ...(word.endsWith('y') ? [`${word.slice(0, -1)}ies`] : []),
    ...(word.endsWith('s') ? [word.slice(0, -1)] : []),
    ...(word.endsWith('ses') ? [word.slice(0, -2)] : []),
  ]);
  const forbidden = new Set(forms.map((form) => form.toLowerCase()));
  return (prose.match(/[a-z0-9]+/giu) ?? []).find((word) => forbidden.has(word.toLowerCase()));
}

it('S1 independently sweeps every removed stock prop for names, word parts and synonyms', () => {
  const leaks: string[] = [];
  let checked = 0;
  for (const [tag, entry] of Object.entries(catalogData.components)) {
    for (const name of Object.keys(entry.props)) {
      const props = Object.fromEntries(
        Object.entries(entry.props).filter(([prop]) => prop !== name),
      );
      const catalog: Catalog = { ...catalogData, components: { [tag]: { ...entry, props } } };
      for (const verbosity of [undefined, 'compact'] as const) {
        checked += 1;
        const result = propAwarePrompt(catalog, { guidance: 'available-props', verbosity });
        if (!result.ok) {
          expect(tag).toBe('ki-chart');
          expect(result.issues).toMatchObject([{ code: 'empty-subset' }]);
          continue;
        }
        const leak = proseLeak(result.artifact, name);
        if (leak !== undefined) leaks.push(`${tag}.${name} [${verbosity ?? 'full'}]: ${leak}`);
      }
    }
  }
  expect(checked).toBe(2966);
  expect(leaks).toEqual([]);
});

it('S1 independently sweeps registered consumer props in both verbosities', () => {
  const props = Object.fromEntries(
    ['href', 'transcript-href', 'title', 'size', 'src', 'aria-label'].map((name) => [
      name,
      { type: 'string', description: `Control the ${name}.` },
    ]),
  );
  const tag = 'demo-guidance';
  const registration = createCatalog({
    components: {
      [tag]: {
        tag,
        props,
        slots: {},
        events: {},
        description: 'Shows links and source requirements.',
        whenToUse:
          'Set HREFS and the transcriptHref. Give the group a size. Provide the title and AriaLabels.',
        whenNotToUse: 'Keep long workflows on separate screens.',
      },
    },
  });
  if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
  const { catalog } = registration;
  const entry = catalog.components[tag];
  let checked = 0;
  for (const name of Object.keys(entry.props)) {
    const narrowed = Object.fromEntries(
      Object.entries(entry.props).filter(([key]) => key !== name),
    );
    const host = { ...catalog, components: { [tag]: { ...entry, props: narrowed } } };
    for (const verbosity of [undefined, 'compact'] as const) {
      const result = propAwarePrompt(host, { guidance: 'available-props', verbosity });
      if (!result.ok) throw new Error(JSON.stringify(result.issues));
      expect(proseLeak(result.artifact, name), name).toBeUndefined();
      checked += 1;
    }
  }
  expect(checked).toBe(12);
});
