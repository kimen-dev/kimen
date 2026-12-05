import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import manifest from '../package.json' with { type: 'json' };
import paritySize from './fixtures/native-parity-size-policy.json' with { type: 'json' };

const roots = [];

it('checks main-build parity in the ordinary native test target', () => {
  expect(manifest.scripts.test.split(' && ')).toContain(
    'node scripts/check-differential-parity.mjs',
  );
});
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

it('records independent native modal visibility as a disclosure adaptation', () => {
  const spec = readFileSync(
    new URL('../../../specs/286-react-native-ai-leaves/spec.md', import.meta.url),
    'utf8',
  );
  const [disclosures, ...components] = spec.split('## Native applicability\n')[1].split(/^### /mu);
  const toolCall = components.find((section) => section.startsWith('ki-tool-call\n'));
  expect(disclosures).toMatch(/^\| S7 \| Adapted \|/mu);
  expect(toolCall).toMatch(/^\| S3 \| Adapted \|/mu);
  expect(toolCall).toMatch(/^\| S4 \| Adapted \|/mu);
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
])('bundles %s without ButtonGroup overlay decoration', async (entry) => {
  const { bundleNativeEntry } = await import('./size.mjs');
  const { metafile } = bundleNativeEntry(entry, { metafile: true });
  const chunks = Object.keys(metafile.inputs).filter((path) => path.startsWith('dist/'));
  const overlayChunks = chunks.filter((path) =>
    /^\/\/ src\/grouped-(?:anchor|overlay-trigger)\.tsx?$/mu.test(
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

it.each(['./ki-toolbar', './ki-user-menu', './ki-conversation-list'])(
  'keeps the authored trigger name observer out of the %s bundle',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    expect(bundleNativeEntry(entry).outputFiles[0].text).not.toMatch(/\bonName:/u);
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

// Pin the reviewed gzip cap and check raw bytes here so the test is independent of zlib.
it.each([
  ['./ki-avatar', 3_746, 1_675],
  ['./ki-indicator', 2_637, 1_200],
  ['./ki-status', 2_682, 1_300],
  ['./ki-checkbox', 6_279, 2_647],
  ['./ki-number-input', 10_684, 4_407],
  // Directional focus and group names measure 8,111 B raw plus 64 B.
  ['./ki-radio-group', 8_175, 3_314],
  ['./ki-switch', 6_068, 2_549],
  // Use measured raw bytes plus 64 B after adding the shared role reader.
  ['./ki-description', 4_527, 2_021],
  ['./ki-description-list', 5_783, 2_462],
  ['./ki-image', 7_062, 3_130],
])(
  'preserves the %s footprint when unused passive focus helpers are removed',
  async (entry, rawCap, gzipCap) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    const { contents } = bundleNativeEntry(entry).outputFiles[0];
    expect(contents.length).toBeLessThanOrEqual(rawCap);
    expect(budgets[entry]).toBe(gzipCap);
  },
);

it('preserves the original CheckboxGroup gzip cap', () => {
  expect(budgets['./ki-checkbox-group']).toBe(3_345);
});

it('keeps the production Badge import within the main-branch gzip cap', async () => {
  const { bundleNativeEntry, measureGzipSize } = await import('./size.mjs');
  const { contents } = bundleNativeEntry('./ki-badge').outputFiles[0];
  expect(measureGzipSize(contents)).toBeLessThanOrEqual(paritySize['./ki-badge'].main);
});

it('ships the native expanded state without browser panel relationship code', async () => {
  const { bundleNativeEntry } = await import('./size.mjs');
  const { text } = bundleNativeEntry('./ki-button').outputFiles[0];
  expect(text).toContain('expanded');
  expect(text).not.toMatch(/\b(?:ariaControlsElements|aria-controls)\b/u);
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
  expect(budgets['./ki-timeline'] + budgets['./ki-timeline-item']).toBe(8_116);
});

it('keeps expanded-trigger accessibility actions out of the production Tooltip bundle', async () => {
  const { bundleNativeEntry } = await import('./size.mjs');
  const tooltip = bundleNativeEntry('./ki-tooltip').outputFiles[0].text;
  const menu = bundleNativeEntry('./ki-menu').outputFiles[0].text;
  expect(tooltip).toContain('"dismiss"');
  for (const action of ['"expand"', '"collapse"']) {
    expect(tooltip).not.toContain(action);
    expect(menu).toContain(action);
  }
});

it.each(['./ki-card', './ki-description'])(
  'keeps unused accessibility range aliases out of the %s bundle',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    const { text } = bundleNativeEntry(entry).outputFiles[0];
    expect(text).toContain('accessibilityRole');
    expect(text).not.toContain('aria-valuenow');
    expect(text).not.toContain('aria-expanded');
  },
);

it.each(['./ki-button', './ki-popover', './ki-menu'])(
  'keeps the TreeItem resolver out of the %s disclosure bundle',
  async (entry) => {
    const { bundleNativeEntry } = await import('./size.mjs');
    expect(bundleNativeEntry(entry).outputFiles[0].text).not.toContain('Level {level}');
  },
);

it.each([
  ['./ki-relative-time', 1_600],
  ['./ki-timeline-item', 6_000],
])('keeps %s close to its original gzip budget', async (entry, cap) => {
  const { bundleNativeEntry, measureGzipSize } = await import('./size.mjs');
  const { contents } = bundleNativeEntry(entry).outputFiles[0];
  expect(measureGzipSize(contents)).toBeLessThanOrEqual(cap);
});
