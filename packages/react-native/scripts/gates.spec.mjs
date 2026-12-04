import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

it('shares TypeScript test discovery between Jest and native traceability', async () => {
  const { nativeTestPaths } = await import('./native-traceability.mjs');
  const root = mkdtempSync(join(tmpdir(), 'kimen-rn-discovery-'));
  roots.push(root);
  const tests = join(root, 'tests');
  mkdirSync(tests);
  for (const file of ['button.test.ts', 'theme.test.tsx', 'helper.tsx']) {
    writeFileSync(join(tests, file), '');
  }
  expect(nativeTestPaths(root).sort()).toEqual(['tests/button.test.ts', 'tests/theme.test.tsx']);
  const { default: discovery } = await import('../native-test-discovery.json', {
    with: { type: 'json' },
  });
  const { default: config } = await import('../jest.config.cjs');
  expect(config.testMatch).toEqual([`<rootDir>/${discovery.pattern}`]);
});

it('bundles public theme entries through the packed export targets', async () => {
  const { bundleNativeEntry } = await import('./size.mjs');
  const result = bundleNativeEntry('./theme/onmars', { metafile: true });
  const inputs = Object.keys(result.metafile.inputs);
  expect(inputs).toContain('dist/theme/onmars.js');
  expect(inputs.some((path) => path.startsWith('src/'))).toBe(false);
  expect(() => bundleNativeEntry('./theme/missing')).toThrow('Could not resolve');
});

it.each(['./ki-button', './ki-icon-button'])(
  'bundles %s without the authored interaction detector',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    const { metafile } = bundleNativeEntry(entry, { metafile: true });
    const inputs = Object.keys(metafile.inputs).filter((path) => path.startsWith('dist/'));
    const detectorChunks = inputs.filter((path) => {
      const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
      return /^\/\/ src\/authored-interaction\.ts$/mu.test(source);
    });
    expect(detectorChunks).toEqual([]);
  },
);

it.each([
  './ki-button',
  './ki-icon-button',
  './ki-popover',
  './ki-conversation-list',
  './ki-notification-center',
])('bundles %s without ButtonGroup overlay support', async (entry) => {
  const { bundleNativeEntry } = await import('./size.mjs');
  const { metafile } = bundleNativeEntry(entry, { metafile: true });
  const chunks = Object.keys(metafile.inputs).filter((path) => path.startsWith('dist/'));
  const overlayChunks = chunks.filter((path) =>
    /^\/\/ src\/(?:overlay-control|grouped-anchor|grouped-overlay-trigger)\.tsx?$/mu.test(
      readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'),
    ),
  );
  expect(overlayChunks).toEqual([]);
});

it.each(['./ki-menu', './ki-popover'])(
  'keeps Tooltip long-press decoration out of the %s bundle',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    const { text } = bundleNativeEntry(entry).outputFiles[0];
    expect(text).not.toContain('delayLongPress:');
  },
);

it.each(['./ki-avatar', './ki-qr'])(
  'keeps field-only focus code out of the %s production bundle',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    const { text } = bundleNativeEntry(entry).outputFiles[0];
    expect(text).toContain('screenReaderFocusable');
    expect(text).not.toContain('"field"');
  },
);

it.each(['./ki-number-input', './ki-status'])(
  'keeps the production %s import within its gzip cap',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    const { contents } = bundleNativeEntry(entry).outputFiles[0];
    expect(gzipSync(contents, { level: 9 }).length).toBeLessThanOrEqual(budgets[entry]);
  },
);

it('keeps disclosure-specific code out of the production button import', async () => {
  const { bundleNativeEntry } = await import('./size.mjs');
  const { text } = bundleNativeEntry('./ki-button').outputFiles[0];
  expect(text.match(/\b(?:disclosure|expanded)\b/u)?.[0]).toBeUndefined();
});

it('bundles Toast dismissal without the Icon Button component', async () => {
  const { bundleNativeEntry } = await import('./size.mjs');
  const { metafile } = bundleNativeEntry('./ki-toast', { metafile: true });
  const iconButtonChunks = Object.keys(metafile.inputs)
    .filter((path) => path.startsWith('dist/'))
    .filter((path) => {
      const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
      return /^\/\/ src\/ki-icon-button\.tsx$/mu.test(source);
    });
  expect(iconButtonChunks).toEqual([]);
});

it.each(['./ki-list', './ki-list-item'])(
  'bundles %s without the KiIcon renderer',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    const { metafile } = bundleNativeEntry(entry, { metafile: true });
    const iconChunks = Object.keys(metafile.inputs)
      .filter((path) => path.startsWith('dist/'))
      .filter((path) => {
        const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
        return /^\/\/ src\/ki-icon\.tsx$/mu.test(source);
      });
    expect(iconChunks).toEqual([]);
  },
);

it('keeps the Timeline pair limit equal to the sum of its entry caps', async () => {
  const { default: budgets } = await import('../size-budgets.json', {
    with: { type: 'json' },
  });
  expect(budgets['./ki-timeline'] + budgets['./ki-timeline-item']).toBe(6_603);
});
