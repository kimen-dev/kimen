// @spec:277-react-native-foundation
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';

test('S3 and S4 select the device scheme unless there is an explicit scheme', async () => {
  const { selectNativeTheme } = await import('../dist/react-native/index.js');
  const light = selectNativeTheme({ theme: 'material3', deviceScheme: 'dark', scheme: 'light' });
  const dark = selectNativeTheme({ theme: 'material3', deviceScheme: 'dark' });
  assert.equal(dark.scheme, 'dark');
  assert.equal(light.scheme, 'light');
  assert.notEqual(dark.tokens['ki-surface-base'], light.tokens['ki-surface-base']);
  assert.equal(selectNativeTheme().scheme, 'light');
});

test('S5 contrast composes reduced transparency and resolves component aliases', async () => {
  const { selectNativeTheme } = await import('../dist/react-native/index.js');
  const base = selectNativeTheme();
  const high = selectNativeTheme({ increasedContrast: true });
  assert.equal(high.reducedTransparency, true);
  assert.notEqual(high.tokens['ki-outline-control'], base.tokens['ki-outline-control']);
  assert.equal(high.tokens['ki-dialog-bg-image'], 'none');
});

test('S6 motion, bold text and font scale remain independent', async () => {
  const { selectNativeTheme } = await import('../dist/react-native/index.js');
  const theme = selectNativeTheme({ reducedMotion: true, boldText: true, fontScale: 2 });
  assert.equal(theme.reducedMotion, true);
  assert.equal(theme.boldText, true);
  assert.equal(theme.fontScale, 2);
  assert.equal(theme.reducedTransparency, false);
});

test('native compositions keep the same keys, match representative CSS values and convert native values', async () => {
  const { selectNativeTheme, nativeThemes, nativeDensities, nativeSchemes } = await import(
    '../dist/react-native/index.js'
  );
  const defaultTheme = selectNativeTheme();
  const keys = Object.keys(defaultTheme.tokens).sort();
  assert.ok(keys.length > 1000);
  assert.equal(defaultTheme.tokens['ki-space-md'], 8);
  assert.deepEqual(defaultTheme.tokens['ki-color-brand-500-alpha-2'], 'rgba(188, 76, 38, 0.2)');
  assert.equal(defaultTheme.tokens['ki-spinner-ring-duration'], 800);
  assert.equal(defaultTheme.tokens['ki-motion-easing-activity-pulse'].length, 4);
  assert.equal(typeof defaultTheme.tokens['ki-elevation-e1'][0].offsetX, 'number');
  assert.equal(typeof defaultTheme.typography['body-1'].fontSize, 'number');
  assert.equal(typeof defaultTheme.typography['body-1'].lineHeight, 'number');
  for (const theme of nativeThemes) {
    for (const scheme of nativeSchemes) {
      for (const density of nativeDensities) {
        for (const modes of [{}, { reducedTransparency: true }, { increasedContrast: true }]) {
          const value = selectNativeTheme({ theme, scheme, density, ...modes });
          assert.deepEqual(Object.keys(value.tokens).sort(), keys);
          assert.deepEqual(Object.keys(value.typography), Object.keys(defaultTheme.typography));
        }
      }
    }
  }
  assert.notEqual(
    selectNativeTheme({ density: 'touch' }).tokens['ki-density-target-min'],
    defaultTheme.tokens['ki-density-target-min'],
  );
  const css = await readFile(new URL('../dist/css/tokens.css', import.meta.url), 'utf8');
  assert.match(
    css,
    /--ki-color-brand-500-alpha-2:\s*color-mix\(in srgb,\s*var\(--ki-color-brand-500\) 20%,\s*transparent\)/u,
  );
});
