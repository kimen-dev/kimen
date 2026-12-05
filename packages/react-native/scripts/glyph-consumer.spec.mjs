import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { buildSync } from 'esbuild';
import { expect, it } from 'vitest';

import manifest from '../native-components.json' with { type: 'json' };
import { nativeRoot } from './shared-logic.mjs';

const require = createRequire(import.meta.url);

function consumer(entries, glyphs) {
  const { outputFiles } = buildSync({
    absWorkingDir: nativeRoot,
    stdin: {
      resolveDir: nativeRoot,
      contents: `
        ${entries}
        import { getIcon } from './dist/shared/icon-registry.js';
        export const registered = ${JSON.stringify(glyphs)}.map(getIcon);
      `,
    },
    tsconfigRaw: {},
    bundle: true,
    minify: true,
    treeShaking: true,
    format: 'cjs',
    platform: 'neutral',
    logLevel: 'silent',
    external: ['react', 'react-native', 'react-native-svg'],
    define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
    write: false,
  });
  const module = { exports: {} };
  runInNewContext(outputFiles[0].text, {
    module,
    require: (peer) =>
      peer === 'react-native' || peer === 'react-native-svg' ? {} : require(peer),
  });
  return module.exports.registered;
}

const formsConsumers = [
  ['ki-checkbox', 'KiCheckbox', ['check', 'minus']],
  ['ki-switch', 'KiSwitch', ['check', 'minus']],
  ['ki-number-input', 'KiNumberInput', ['minus', 'plus']],
  ['ki-chip', 'KiChip', ['check', 'x']],
  ['ki-chip-group', 'KiChipGroup', ['check', 'x', 'grip-vertical']],
  ['ki-rating', 'KiRating', ['star', 'heart']],
  ['ki-select', 'KiSelect', ['chevron-down', 'check']],
  ['ki-combobox', 'KiCombobox', ['check', 'x']],
  ['ki-search', 'KiSearch', ['search', 'x', 'history']],
  ['ki-filter-bar', 'KiFilterBar', ['search', 'chevron-down', 'check']],
];

// Direct imports are also tested on wave branches that lack the Forms entries.
for (const [tag, component, glyphs] of formsConsumers) {
  if (manifest[tag]?.status !== 'landed') continue;
  it(`keeps the glyph registrations in a production consumer of ${tag}`, () => {
    const registered = consumer(`export { ${component} } from '@kimen/react-native/${tag}';`, [
      ...glyphs,
      'calendar',
    ]);
    expect(registered).toEqual([
      ...glyphs.map((glyph) =>
        expect.stringContaining(glyph === 'grip-vertical' ? '<circle' : '<path'),
      ),
      undefined,
    ]);
  });
}

it.each([
  ['ki-chip', 'KiChip'],
  ['ki-combobox', 'KiCombobox'],
  ['ki-filter-bar', 'KiFilterBar'],
])('keeps the reorder grip glyph out of %s', (tag, component) => {
  if (manifest[tag]?.status !== 'landed') return;
  expect(
    consumer(`export { ${component} } from '@kimen/react-native/${tag}';`, ['grip-vertical']),
  ).toEqual([undefined]);
});

it.each(['check', 'minus', 'plus'])('keeps direct production registration for %s', (glyph) => {
  expect(consumer(`import '@kimen/react-native/icons/${glyph}';`, [glyph, 'calendar'])).toEqual([
    expect.stringContaining('<path'),
    undefined,
  ]);
});

const displayConsumers = [
  ['ki-image', 'KiImage', ['image']],
  ['ki-list-item', 'KiListItem', ['check', 'chevron-left', 'chevron-right']],
  ['ki-stat', 'KiStat', ['trending-down', 'trending-up']],
];

for (const [tag, component, glyphs] of displayConsumers) {
  if (manifest[tag]?.status !== 'landed') continue;
  it(`keeps the glyph registrations in a production consumer of ${tag}`, () => {
    const registered = consumer(`export { ${component} } from '@kimen/react-native/${tag}';`, [
      ...glyphs,
      'calendar',
    ]);
    expect(registered).toEqual([...glyphs.map(() => expect.stringContaining('<path')), undefined]);
  });
}

it('keeps an authored empty-state glyph in a production consumer', () => {
  if (manifest['ki-empty-state']?.status !== 'landed') return;
  expect(
    consumer(
      `import '@kimen/react-native/icons/inbox';
     export { KiEmptyState } from '@kimen/react-native/ki-empty-state';`,
      ['inbox', 'calendar'],
    ),
  ).toEqual([expect.stringContaining('<path'), undefined]);
});
