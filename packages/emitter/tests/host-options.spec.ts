// @spec:301-catalog-host-options
import { createHash } from 'node:crypto';
import type { Catalog } from '@kimen/catalog';
import { catalogData } from '@kimen/catalog';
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
    expect(propAwarePrompt(catalogData, options)).toEqual(
      catalogPrompt(catalogData, { components: ['ki-card'] }),
    );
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
