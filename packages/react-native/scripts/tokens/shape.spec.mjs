import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

import manifest from '../../native-components.json' with { type: 'json' };
import { themeRegistry } from '../../../tokens/style-dictionary.config.mjs';
import { resolveNativeComposition } from './native-values.mjs';

const token = (name, value, type) => ({
  name,
  path: name.split('-'),
  $type: type,
  original: { $value: value },
});

it('resolves known em context and defers em where text size is unknown', () => {
  const dictionary = {
    allTokens: [
      token('ki-stat-value-size', '22px', 'dimension'),
      token('ki-stat-value-letter-spacing', '-0.015em', 'dimension'),
      token('ki-typography-letter-spacing-md', '-0.015em', 'dimension'),
      token('ki-benchmark-transform', 'scale(0.98)', 'other'),
      token('ki-benchmark-backdrop-filter', 'blur(5px)', 'other'),
      token(
        'ki-benchmark-bg-image',
        'linear-gradient(180deg, #000000, rgba(255,255,255,1) 100%)',
        'gradient',
      ),
    ],
  };
  const names = new Set(dictionary.allTokens.map(({ name }) => name));
  const { tokens } = resolveNativeComposition(dictionary, 'default', (value) => value, names);
  expect(tokens['ki-stat-value-letter-spacing']).toBeCloseTo(-0.33);
  expect(tokens['ki-typography-letter-spacing-md']).toEqual({ em: -0.015 });
  expect(tokens['ki-benchmark-transform']).toEqual([{ scale: 0.98 }]);
  expect(tokens['ki-benchmark-backdrop-filter']).toBeNull();
  expect(tokens['ki-benchmark-bg-image']).toEqual({
    angle: 180,
    stops: [
      { offset: 0, color: '#000000' },
      { offset: 1, color: 'rgba(255,255,255,1)' },
    ],
  });
});

it('selects the scheme of a light-dark color through an alias', () => {
  const dictionary = {
    allTokens: [
      token('series', 'light-dark(#bc4c26, #dd6f48)', 'color'),
      token('ink', '{series}', 'color'),
    ],
  };
  const names = new Set(['ink']);
  const resolveMix = (value) => value;
  expect(
    resolveNativeComposition(dictionary, 'default', resolveMix, names, 'light').tokens.ink,
  ).toBe('#bc4c26');
  expect(
    resolveNativeComposition(dictionary, 'default', resolveMix, names, 'dark').tokens.ink,
  ).toBe('#dd6f48');
});

it('resolves a scheme branch that references a scheme-dependent palette token', () => {
  const dictionary = {
    allTokens: [
      token('palette', 'light-dark(#bc4c26, #dd6f48)', 'color'),
      token('series', 'light-dark(#b78515, var(--palette))', 'color'),
      token('ink', '{series}', 'color'),
    ],
  };
  const names = new Set(['ink']);
  const identity = (value) => value;
  expect(resolveNativeComposition(dictionary, 'default', identity, names, 'light').tokens.ink).toBe(
    '#b78515',
  );
  expect(resolveNativeComposition(dictionary, 'default', identity, names, 'dark').tokens.ink).toBe(
    '#dd6f48',
  );
});

it('ships independently selectable semantic and component entries, including meaningful deltas', async () => {
  const { selectNativeTheme: onmars } = await import('../../dist/theme/onmars.js');
  const { selectNativeTheme: material } = await import('../../dist/theme/material3.js');
  const { tokens: spinner } = await import('../../dist/theme/onmars/ki-spinner.js');
  const light = onmars();
  expect(light.tokens).not.toHaveProperty('ki-spinner-size');
  expect(light.tokens).not.toHaveProperty('ki-chart-color-1');
  expect(spinner.select({})['ki-spinner-size']).toBe(20);
  expect(spinner.select({})['ki-spinner-ring-duration']).toBe(800);
  expect(light.tokens['ki-motion-easing-activity-pulse']).toHaveLength(4);
  expect(onmars({ scheme: 'dark' }).tokens['ki-surface-base']).not.toBe(
    light.tokens['ki-surface-base'],
  );
  expect(material().tokens['ki-surface-base']).not.toBe(light.tokens['ki-surface-base']);
  expect(onmars({ increasedContrast: true }).tokens['ki-outline-control']).not.toBe(
    light.tokens['ki-outline-control'],
  );
  expect(onmars({ density: 'touch' }).tokens['ki-density-target-min']).toBe(44);
  expect(onmars({ reducedTransparency: true }).tokens['ki-surface-danger-tint']).not.toBe(
    light.tokens['ki-surface-danger-tint'],
  );
  expect(light.typography['body-1']).toMatchObject({
    fontSize: 13,
    fontWeight: 500,
    lineHeight: 24,
  });
  for (const brand of Object.keys(themeRegistry)) {
    const { selectNativeTheme: theme } = await import(
      new URL(`../../dist/theme/${brand}.js`, import.meta.url).href
    );
    const groupDirectory = new URL(`../../dist/theme/${brand}/`, import.meta.url);
    const groups = await Promise.all(
      readdirSync(groupDirectory)
        .filter((name) => name.endsWith('.js'))
        .map(async (name) => (await import(fileURLToPath(new URL(name, groupDirectory)))).tokens),
    );
    expect(groups.map(({ component }) => component).sort()).toEqual(Object.keys(manifest).sort());
    const selectors = [(options) => theme(options).tokens, ...groups.map(({ select }) => select)];
    for (const select of selectors) {
      const keys = Object.keys(select({})).sort();
      for (const scheme of ['light', 'dark']) {
        for (const density of ['default', 'compact', 'touch']) {
          for (const mode of [{}, { increasedContrast: true }, { reducedTransparency: true }]) {
            const tokens = select({ scheme, density, ...mode });
            expect(Object.keys(tokens).sort()).toEqual(keys);
            expect(JSON.stringify(tokens)).not.toMatch(
              /(?:fit-content|color-mix\(|var\(|blur\(|scale\(|linear-gradient\(|light-dark\()/u,
            );
          }
        }
      }
    }
  }
});

it.each([
  ['ki-calendar', 'ki-segmented-control', 'ki-segmented-track-bg'],
  ['ki-description-list', 'ki-list', 'ki-list-item-primary-font-weight'],
  ['ki-description-list', 'ki-description', 'ki-description-value-gap'],
  ['ki-filter-bar', 'ki-input', 'ki-input-rest-placeholder-fg'],
  ['ki-show-more', 'ki-code-block', 'ki-code-bg'],
  ['ki-table', 'ki-checkbox', 'ki-checkbox-radius'],
])(
  'projects %s source-role paint from %s for independent theme imports',
  async (owner, source, key) => {
    for (const brand of Object.keys(themeRegistry)) {
      const group = async (tag) =>
        (await import(new URL(`../../dist/theme/${brand}/${tag}.js`, import.meta.url).href)).tokens;
      const composite = await group(owner);
      const origin = await group(source);
      for (const scheme of ['light', 'dark']) {
        const profile = { scheme, increasedContrast: true, density: 'touch' };
        expect(composite.select(profile)[key]).toBeDefined();
        expect(composite.select(profile)[key]).toEqual(origin.select(profile)[key]);
      }
    }
  },
);
