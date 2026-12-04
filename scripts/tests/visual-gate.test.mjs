// Visual-regression gate consistency (Art. X). The gate arms explicitly via
// the versioned packages/elements/browser-tests/visual/ARMED marker:
// - armed  -> every visual spec must keep its full set of committed linux
//   baselines, so "disarming" the gate by deleting PNGs is detected here.
// - disarmed -> the README must document the two-step bootstrap that leads
//   to arming, so the disarmed state is always a documented transition and
//   never a silent permanent hole.
// @spec:069-ki-icon
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { visualGalleryThemes } from '../../packages/elements/browser-tests/visual/theme-matrix.ts';
import { discoverComponents } from '../lib/component-inventory.mjs';
import { RELEASE_BROWSER_ENGINES } from '../release/compose-gate-evidence.mjs';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const browserTestsDirectory = join(repositoryRoot, 'packages/elements/browser-tests');
const componentsDirectory = join(repositoryRoot, 'packages/elements/src/components');
const armedMarkerPath = join(browserTestsDirectory, 'visual/ARMED');
const harnessPath = join(browserTestsDirectory, 'visual/harness.ts');
const readmePath = join(browserTestsDirectory, 'README.md');
const screenshotsDirectory = join(browserTestsDirectory, '__screenshots__');

const VISUAL_SPEC = /^(?:ki-[a-z0-9-]+|native-controls)\.visual(?:\.dark)?\.browser\.spec\.ts$/u;
// The release matrix runs the whole browser suite, visual specs included, on
// all three engines, and a capture compares only against the baseline of its
// own engine: every engine needs its own committed set. The release workflow
// and the baselines workflow name the same engines (release-workflow and
// visual-baselines-workflow tests).
const ENGINES = RELEASE_BROWSER_ENGINES;
const DISARMED_NOTICE = 'visual gate DISARMED — bootstrap pending, see README';

const specsFor = (tag) => [`${tag}.visual.browser.spec.ts`, `${tag}.visual.dark.browser.spec.ts`];

function parseArmedMarker(content) {
  const value = content.trim();
  if (value !== 'true' && value !== 'false') {
    throw new Error(
      `visual/ARMED must be exactly "true" or "false", found ${JSON.stringify(value)}`,
    );
  }
  return value === 'true';
}

// The harness and audit read the same matrix. The screenshot matcher appends
// the browser and platform to the capture name.
function expectedLinuxBaselines(specFileName, engine = 'chromium') {
  const scheme = specFileName.endsWith('.visual.dark.browser.spec.ts') ? 'dark' : 'light';
  const component = specFileName.replace(/\.visual(?:\.dark)?\.browser\.spec\.ts$/u, '');
  return visualGalleryThemes(component, scheme).map(
    (theme) => `${component}-${theme}-${scheme}-gallery-${engine}-linux.png`,
  );
}

function missingLinuxBaselines(specFileNames, existingBaselinesBySpec, engines = ENGINES) {
  return engines.flatMap((engine) =>
    specFileNames.flatMap((spec) =>
      expectedLinuxBaselines(spec, engine)
        .filter((baseline) => !(existingBaselinesBySpec.get(spec)?.has(baseline) ?? false))
        .map((baseline) => `${spec}/${baseline}`),
    ),
  );
}

async function visualSpecFiles() {
  const entries = await Promise.all([
    readdir(browserTestsDirectory, { withFileTypes: true }),
    readdir(componentsDirectory, { recursive: true, withFileTypes: true }),
  ]);
  const specs = entries.flat().filter((entry) => entry.isFile() && VISUAL_SPEC.test(entry.name));
  const names = specs.map(({ name }) => name);
  assert.equal(new Set(names).size, names.length, 'visual spec filenames must be unique');
  return names.toSorted();
}

async function committedLinuxBaselines(specFileNames) {
  const existing = new Map();
  for (const spec of specFileNames) {
    const files = await readdir(join(screenshotsDirectory, spec)).catch(() => []);
    existing.set(spec, new Set(files.filter((file) => file.endsWith('-linux.png'))));
  }
  return existing;
}

test('the ARMED marker is exactly true or false', async () => {
  const armed = parseArmedMarker(await readFile(armedMarkerPath, 'utf8'));

  assert.equal(typeof armed, 'boolean');
  assert.throws(() => parseArmedMarker('yes'), /must be exactly "true" or "false"/);
  assert.throws(() => parseArmedMarker(''), /must be exactly "true" or "false"/);
});

test('the expected baseline names mirror the harness capture matrix', () => {
  assert.deepEqual(expectedLinuxBaselines('ki-badge.visual.browser.spec.ts'), [
    'ki-badge-onmars-light-gallery-chromium-linux.png',
    'ki-badge-material3-light-gallery-chromium-linux.png',
  ]);
  assert.deepEqual(expectedLinuxBaselines('ki-badge.visual.dark.browser.spec.ts'), [
    'ki-badge-onmars-dark-gallery-chromium-linux.png',
  ]);
  assert.deepEqual(expectedLinuxBaselines('ki-badge.visual.browser.spec.ts', 'webkit'), [
    'ki-badge-onmars-light-gallery-webkit-linux.png',
    'ki-badge-material3-light-gallery-webkit-linux.png',
  ]);
});

test('S12 the icon gallery requires both themes in both schemes', () => {
  assert.deepEqual(expectedLinuxBaselines('ki-icon.visual.browser.spec.ts'), [
    'ki-icon-onmars-light-gallery-chromium-linux.png',
    'ki-icon-material3-light-gallery-chromium-linux.png',
  ]);
  assert.deepEqual(expectedLinuxBaselines('ki-icon.visual.dark.browser.spec.ts'), [
    'ki-icon-onmars-dark-gallery-chromium-linux.png',
    'ki-icon-material3-dark-gallery-chromium-linux.png',
  ]);
});

test('the code block gallery requires both themes in both schemes', () => {
  assert.deepEqual(expectedLinuxBaselines('ki-code-block.visual.browser.spec.ts'), [
    'ki-code-block-onmars-light-gallery-chromium-linux.png',
    'ki-code-block-material3-light-gallery-chromium-linux.png',
  ]);
  assert.deepEqual(expectedLinuxBaselines('ki-code-block.visual.dark.browser.spec.ts'), [
    'ki-code-block-onmars-dark-gallery-chromium-linux.png',
    'ki-code-block-material3-dark-gallery-chromium-linux.png',
  ]);
});

test('the native controls audit discovers all twelve Linux comparisons', async () => {
  const specs = specsFor('native-controls');
  const discovered = await visualSpecFiles();
  assert.deepEqual(
    discovered.filter((spec) => specs.includes(spec)),
    specs.toSorted(),
  );

  const expected = ['chromium', 'firefox', 'webkit'].flatMap((engine) =>
    ['light', 'dark'].flatMap((scheme, index) =>
      ['onmars', 'material3'].map(
        (theme) => `${specs[index]}/native-controls-${theme}-${scheme}-gallery-${engine}-linux.png`,
      ),
    ),
  );
  assert.deepEqual(missingLinuxBaselines(specs, new Map()), expected);
});

test('a deleted linux baseline is detected by the armed audit', () => {
  const specs = ['ki-badge.visual.browser.spec.ts', 'ki-badge.visual.dark.browser.spec.ts'];
  const complete = new Map([
    [specs[0], new Set(expectedLinuxBaselines(specs[0]))],
    [specs[1], new Set(expectedLinuxBaselines(specs[1]))],
  ]);
  assert.deepEqual(missingLinuxBaselines(specs, complete, ['chromium']), []);

  const gutted = new Map(complete);
  gutted.set(specs[1], new Set());
  assert.deepEqual(missingLinuxBaselines(specs, gutted, ['chromium']), [
    'ki-badge.visual.dark.browser.spec.ts/ki-badge-onmars-dark-gallery-chromium-linux.png',
  ]);
});

test('a baseline set complete for one engine is still incomplete for the others', () => {
  const spec = 'ki-badge.visual.dark.browser.spec.ts';
  const chromiumOnly = new Map([[spec, new Set(expectedLinuxBaselines(spec))]]);

  assert.deepEqual(missingLinuxBaselines([spec], chromiumOnly), [
    `${spec}/ki-badge-onmars-dark-gallery-firefox-linux.png`,
    `${spec}/ki-badge-onmars-dark-gallery-webkit-linux.png`,
  ]);
});

test('an armed visual gate keeps every committed linux baseline', async () => {
  const armed = parseArmedMarker(await readFile(armedMarkerPath, 'utf8'));
  const specs = await visualSpecFiles();

  assert.ok(specs.length > 0, 'no visual specs found next to the harness');
  if (!armed) {
    // Disarmed bootstrap window: baselines are not required yet; the
    // companion test below pins the documented path OUT of this state.
    return;
  }
  const missing = missingLinuxBaselines(specs, await committedLinuxBaselines(specs));
  assert.deepEqual(
    missing,
    [],
    `visual gate is ARMED but linux baselines are missing (silent disarm?):\n${missing.join('\n')}`,
  );
});

test('every visible component has a light and dark visual spec', async () => {
  const [components, specFiles] = await Promise.all([
    discoverComponents({ workspaceRoot: repositoryRoot }),
    visualSpecFiles(),
  ]);
  const specs = new Set(specFiles);
  const missing = components
    .filter(({ metadata }) => metadata.visual?.coveredBy === undefined)
    .flatMap(({ tag }) => specsFor(tag).filter((spec) => !specs.has(spec)));
  assert.deepEqual(missing, [], `missing visual specs:\n${missing.join('\n')}`);
});

test('data-only children appear in their parent gallery and have no standalone visual spec', async () => {
  const [components, specFiles] = await Promise.all([
    discoverComponents({ workspaceRoot: repositoryRoot }),
    visualSpecFiles(),
  ]);
  const visible = new Set(
    components
      .filter(({ metadata }) => metadata.visual?.coveredBy === undefined)
      .map(({ tag }) => tag),
  );
  const specs = new Set(specFiles);
  for (const { tag: child, metadata } of components) {
    const parent = metadata.visual?.coveredBy;
    if (parent === undefined) continue;
    assert.ok(visible.has(parent), `${child} must name a visible gallery owner`);
    const gallery = await readFile(join(componentsDirectory, parent, 'gallery.ts'), 'utf8');
    assert.match(gallery, new RegExp(`<${child}[\\s>]`, 'u'));
    for (const spec of specsFor(parent)) assert.ok(specs.has(spec), `missing ${spec}`);
    for (const spec of specsFor(child)) assert.ok(!specs.has(spec), `unexpected ${spec}`);
  }
});

test('a disarmed visual gate is a documented bootstrap, not a silent hole', async () => {
  const armed = parseArmedMarker(await readFile(armedMarkerPath, 'utf8'));
  if (armed) {
    return;
  }
  const readme = await readFile(readmePath, 'utf8');
  const harness = await readFile(harnessPath, 'utf8');

  assert.match(readme, /ARMED/, 'README must describe the ARMED marker');
  assert.ok(readme.includes(DISARMED_NOTICE), 'README must quote the disarmed skip notice');
  assert.match(readme, /visual-baselines/, 'README must point at the baselines workflow');
  assert.match(readme, /`visual\/ARMED`\s+to\s+`true`/, 'README must document the arming flip');
  assert.ok(harness.includes(DISARMED_NOTICE), 'harness must emit the documented skip notice');
});
