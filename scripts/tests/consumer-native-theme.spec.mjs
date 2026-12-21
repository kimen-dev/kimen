// @spec:315-consumer-native-theme
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readFile, realpath, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';

import { parseColor } from '../../packages/tokens/theme-checker/contrast-colors.mjs';
import { checkConsumerStylesheet } from '../../packages/tokens/theme-checker/consumer-stylesheet.mjs';
import { buildPackedThemeExample, snippet } from './fixtures/consumer-theme.mjs';

const run = promisify(execFile);
const native = new URL('../../packages/react-native/', import.meta.url);
const nativeRequire = createRequire(new URL('package.json', native));
const { build } = nativeRequire('esbuild');
const cloneCompiled = (value) => JSON.parse(JSON.stringify(value));

async function installPackedNative(cwd, archive) {
  const installation = join(cwd, 'node_modules/@kimen/react-native');
  await mkdir(installation);
  await run('tar', ['-xzf', archive, '--strip-components', '1', '-C', installation]);
  const manifest = JSON.parse(await readFile(join(installation, 'package.json'), 'utf8'));
  assert.deepEqual(manifest.exports['./theme'], {
    types: './dist/types/react-native/src/theme.d.ts',
    default: './dist/theme.js',
  });
  for (const name of [
    'react',
    'react-native',
    'react-native-svg',
    '@babel/runtime',
    '@jest/globals',
    '@react-native/babel-preset',
    '@react-native/jest-preset',
    '@testing-library/react-native',
    '@types/react',
    'test-renderer',
  ]) {
    const target = await realpath(fileURLToPath(new URL(`node_modules/${name}`, native)));
    const link = join(cwd, 'node_modules', name);
    await mkdir(dirname(link), { recursive: true });
    await symlink(target, link, 'dir');
  }
}

async function nativeConsumer(t) {
  const fixture = await buildPackedThemeExample(t, {
    async beforeBuild({ cwd, pack, markdown, config }) {
      await installPackedNative(cwd, await pack('react-native'));
      config.output = JSON.parse(snippet(markdown, 'json', 'Native output'));
    },
  });
  const { cwd, markdown } = fixture;
  await writeFile(join(cwd, 'App.tsx'), snippet(markdown, 'tsx', 'App.tsx'));
  await writeFile(join(cwd, 'build.mjs'), snippet(markdown, 'js', 'Inspect native profiles'));
  await writeFile(
    join(cwd, 'factory.mjs'),
    "export { createNativeTheme, nativeThemeModules } from '@kimen/react-native/build-theme';\n",
  );
  const importFromApp = (file) => import(pathToFileURL(join(cwd, file)).href);
  const api = await importFromApp('factory.mjs');
  const projected = await importFromApp('build.mjs');
  const emitted = await importFromApp('dist/native/theme.mjs');
  return { ...fixture, importFromApp, api, projected, emitted };
}

test('S1 S2 S3 S4 S5: the packed guide compiles and renders an app-owned theme', async (t) => {
  const { cwd, compiled, css, api, projected, emitted, importFromApp } = await nativeConsumer(t);
  const renderProfiles = [];
  await t.test('S2: native outputs agree with the CSS across all eighteen profiles', async () => {
    const emittedGroups = new Map(
      await Promise.all(
        projected.groups.map(async ({ component }) => [
          component,
          (await importFromApp(`dist/native/${component}.mjs`)).tokens,
        ]),
      ),
    );
    const keys = (value) => Object.keys(value).sort();
    const defaults = projected.theme();
    let seen = 0;
    const problems = checkConsumerStylesheet(css, 'theme.css', (profile, values) => {
      seen += 1;
      const [scheme, density, mode] = profile.split('/');
      const options = {
        scheme,
        density,
        reducedTransparency: mode === 'reduced-transparency',
        increasedContrast: mode === 'contrast-more',
      };
      const theme = projected.theme(options);
      assert.deepEqual(emitted.theme(options), theme);
      assert.deepEqual(keys(theme.tokens), keys(defaults.tokens));
      assert.deepEqual(keys(theme.typography), keys(defaults.typography));
      for (const role of Object.values(theme.typography)) {
        assert.ok(role.fontFamily.length > 0);
        for (const value of [role.fontSize, role.fontWeight, role.lineHeight]) {
          assert.ok(Number.isFinite(value) && value > 0);
        }
      }
      assert.equal(theme.typography['body-1'].fontFamily, 'Georgia');
      assert.equal(theme.reducedTransparency, mode !== 'default');
      for (const key of ['ki-text-high-em', 'ki-text-supporting', 'ki-surface-primary-tint']) {
        assert.deepEqual(
          parseColor(theme.tokens[key]),
          parseColor(values.get(`--${key}`)),
          profile,
        );
      }
      assert.equal(
        theme.tokens['ki-density-space-scale'],
        Number(values.get('--ki-density-space-scale')),
      );
      for (const group of projected.groups) {
        const tokens = group.select(options);
        assert.equal(theme.identity, group.identity);
        assert.deepEqual(keys(tokens), keys(group.select({})));
        assert.deepEqual(tokens, emittedGroups.get(group.component).select(options), profile);
      }
      const button = emittedGroups.get('ki-button').select(options);
      assert.equal(
        button['ki-button-md-height'],
        Number.parseFloat(values.get('--ki-button-md-height')) *
          Number.parseFloat(values.get('--ki-button-md-font-size')),
        profile,
      );
      const title = 16 * Number.parseFloat(values.get('--ki-typography-size-title-1'));
      assert.equal(theme.tokens['ki-typography-size-title-1'], title, profile);
      assert.equal(theme.typography['title-1'].fontSize, title, profile);
      const base =
        Number.parseFloat(values.get('--ki-button-md-height')) *
        Number.parseFloat(values.get('--ki-button-md-font-size'));
      const cssPixels = (name) => {
        const value = values.get(name);
        assert.match(value, /(?:px|rem)$/u);
        return Number.parseFloat(value) * (value.endsWith('rem') ? 16 : 1);
      };
      const offset = cssPixels('--ki-density-control-offset');
      const minimum = cssPixels('--ki-density-target-min');
      const lineRatio = Number.parseFloat(values.get('--ki-typography-line-height-title-1'));
      const markdownTitle =
        cssPixels('--ki-typography-size-body-2') *
        Number.parseFloat(values.get('--ki-typography-size-title-1'));
      renderProfiles.push({
        ...options,
        height: Math.max(Math.min(minimum, base), base + offset),
        title,
        lineHeight: lineRatio * title,
        markdownTitle,
        markdownLineHeight: lineRatio * markdownTitle,
      });
      const card = emittedGroups.get('ki-card').select(options);
      assert.deepEqual(
        parseColor(card['ki-card-bg']),
        parseColor(values.get('--ki-card-bg')),
        profile,
      );
    });
    assert.deepEqual(problems, []);
    assert.equal(seen, 18);
  });

  await t.test(
    'S2: native overlay projections preserve authored action paint and stronger edges',
    () => {
      const input = cloneCompiled(compiled);
      input.profiles['light/default/default']['ki-button-primary-neutral-rest-bg'].value =
        '#123456';
      input.profiles['light/default/default']['ki-popover-border'].value = '#654321';
      input.profiles['light/default/contrast-more']['ki-outline-control'].value = '#333333';
      const { groups } = api.createNativeTheme(input);
      const select = (tag, options = {}) =>
        groups.find(({ component }) => component === tag).select(options);
      assert.equal(select('ki-dialog')['ki-dialog-confirm-primary-rest-bg'], '#123456');
      assert.equal(
        select('ki-notification-center')['ki-notification-center-panel-border'],
        '#654321',
      );
      const contrast = { increasedContrast: true };
      assert.equal(select('ki-menu', contrast)['ki-menu-border'], '#333333');
      assert.equal(select('ki-popover', contrast)['ki-popover-border'], '#333333');
      assert.equal(select('ki-tooltip', contrast)['ki-tooltip-rich-border-color'], '#333333');
      assert.equal(
        select('ki-notification-center', contrast)['ki-notification-center-panel-border'],
        '#333333',
      );
    },
  );

  await t.test('S2: a resolved DTCG color object projects to the same sRGB color as CSS', () => {
    const input = cloneCompiled(compiled);
    input.profiles['light/default/default']['ki-card-bg'] = {
      type: 'color',
      value: { colorSpace: 'srgb', components: [1, 0.99, 0.99] },
    };
    const { groups } = api.createNativeTheme(input);
    assert.equal(
      groups.find(({ component }) => component === 'ki-card').select({})['ki-card-bg'],
      '#fffcfc',
    );
  });

  await t.test(
    'S2 S3: dimension objects convert and contextual units fail with the token name',
    () => {
      const input = cloneCompiled(compiled);
      const id = 'dark/default/default';
      const name = 'ki-button-md-height';
      const entry = input.profiles[id][name];
      input.profiles[id]['ki-button-md-font-size'].value = '18px';
      entry.value = { value: 3, unit: 'em' };
      const height = () =>
        api
          .createNativeTheme(input)
          .groups.find(({ component }) => component === 'ki-button')
          .select({ scheme: 'dark' })[name];
      assert.equal(height(), 54);
      entry.value = '36pt';
      assert.equal(height(), 48);
      entry.value = '2lh';
      input.profiles[id]['ki-button-md-line-height'].value = '1.5em';
      assert.equal(height(), 54);
      input.profiles[id]['ki-typography-size-title-1'].value = '150%';
      const typography = api.createNativeTheme(input).theme({ scheme: 'dark' }).typography;
      assert.equal(typography['title-1'].fontSize, 24);
      for (const value of ['3ch', '20vh', '40%', 'fit-content']) {
        entry.value = value;
        assert.throws(
          () => api.createNativeTheme(input),
          /dark\/default\/default[\s\S]*ki-button-md-height/u,
        );
      }
      entry.value = '3em';
      input.profiles[id]['ki-density-target-min'].value = '2em';
      assert.throws(
        () => api.createNativeTheme(input),
        /dark\/default\/default[\s\S]*ki-density-target-min/u,
      );
    },
  );

  await t.test('S2: the Button rejects absolute width with a token diagnostic', () => {
    const input = cloneCompiled(compiled);
    input.profiles['light/default/default']['ki-button-inline-size'].value = '20rem';
    assert.throws(() => api.createNativeTheme(input), /ki-button-inline-size.*width/u);
  });

  await t.test('S2: an aliased line height keeps the size suffix of its font context', () => {
    const input = cloneCompiled(compiled);
    const profile = input.profiles['light/default/default'];
    profile['ki-empty-state-heading-size-sm'].value = '18px';
    profile['ki-empty-state-heading-line-height-sm'].value = '1.25em';
    const group = api
      .createNativeTheme(input)
      .groups.find(({ component }) => component === 'ki-empty-state');
    assert.equal(group.select({})['ki-empty-state-heading-line-height-sm'], 22.5);
  });

  await t.test(
    'S2: implicit gradient stops are distributed between their explicit neighbors',
    () => {
      const input = cloneCompiled(compiled);
      input.profiles['light/default/default']['ki-feature-icon-bg-image'].value =
        'linear-gradient(180deg, #000000 20%, #444444, #ffffff 60%)';
      const group = api
        .createNativeTheme(input)
        .groups.find(({ component }) => component === 'ki-feature-icon');
      assert.deepEqual(
        group.select({})['ki-feature-icon-bg-image'].stops.map(({ offset }) => offset),
        [0.2, 0.4, 0.6],
      );
    },
  );

  await t.test('S2 S3: unsupported native representations name the profile and token', () => {
    const input = cloneCompiled(compiled);
    const id = 'light/default/default';
    const profile = input.profiles[id];
    for (const [name, value, reason] of [
      ['ki-feature-icon-bg-image', 'radial-gradient(red, blue)', /gradient/u],
      ['ki-feature-icon-bg-image', 'linear-gradient(#000 5px, #fff)', /gradient/u],
      ['ki-feature-icon-bg-image', 'linear-gradient(#000 -20%, #fff 120%)', /gradient/u],
      ['ki-typography-weight-body-normal', 450, /weight/u],
      ['ki-button-md-height', 'calc(3em + 2px)', /numeric/u],
      ['ki-button-md-height', 'auto', /numeric/u],
      ['ki-button-md-height', '2px 3px', /numeric/u],
      ['ki-card-elevated-shadow', '0 1px 5px #000', /shadow/u],
      ['ki-motion-duration-fast', 'auto', /duration/u],
      ['ki-motion-transform-control-press', 'translate(2px)', /transform/u],
      ['ki-motion-easing-standard', [1.5, 0, 0.4, 1], /easing/u],
    ]) {
      const original = profile[name].value;
      profile[name].value = value;
      assert.throws(
        () => api.createNativeTheme(input),
        (error) =>
          error.message.includes(id) && error.message.includes(name) && reason.test(error.message),
      );
      profile[name].value = original;
    }
  });

  await t.test('S3: an unknown version, absent profile or missing token is rejected', () => {
    const create = api.createNativeTheme;
    assert.throws(() => create({ ...compiled, version: 2 }), /unsupported.*version.*1/iu);
    const broken = cloneCompiled(compiled);
    const id = 'dark/touch/contrast-more';
    Reflect.deleteProperty(broken.profiles[id], 'ki-typography-family-body');
    assert.throws(() => create(broken), /dark\/touch\/contrast-more.*ki-typography-family-body/u);
    broken.profiles[id] = {
      ...compiled.profiles[id],
      'ki-button-md-height': { type: 'dimension' },
    };
    assert.throws(() => create(broken), /dark\/touch\/contrast-more.*ki-button-md-height/isu);
    broken.profiles[id] = { ...compiled.profiles[id], 'ki-card-bg-image': { type: null } };
    assert.throws(() => create(broken), /dark\/touch\/contrast-more.*ki-card-bg-image/isu);
    broken.profiles[id] = { ...compiled.profiles[id] };
    Reflect.deleteProperty(broken.profiles[id], 'ki-card-bg-image');
    assert.throws(() => create(broken), /dark\/touch\/contrast-more.*ki-card-bg-image/isu);
    Reflect.deleteProperty(broken.profiles, id);
    assert.throws(() => create(broken), /missing profile dark\/touch\/contrast-more/u);
  });

  await t.test(
    'S3: the packed declarations distinguish built-in and consumer identities',
    async () => {
      await writeFile(
        join(cwd, 'identity.mts'),
        `
import type { CompiledConsumerTheme } from '@kimen/tokens/build-theme';
import { KimenThemeProvider, useKimenTheme, useKimenThemeIdentity } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps, NativeComponentTag, NativeThemeIdentity, NativeConsumerThemeId, NativeThemeName } from '@kimen/react-native/theme';
import { createNativeTheme } from '@kimen/react-native/build-theme';
declare const labels: Record<NativeThemeName, string>;
const label: string = labels[useKimenTheme().theme];
const identity: NativeThemeIdentity = useKimenThemeIdentity();
void [label, identity];
declare const compiled: CompiledConsumerTheme;
const projected = createNativeTheme(compiled);
const external: NativeConsumerThemeId = projected.theme().identity;
const builtIn: NativeThemeName = 'onmars';
// @ts-expect-error Consumer identities are excluded from the built-in name type.
const invalid: NativeThemeName = external;
const props: KimenThemeProviderProps = { theme: projected.theme, groups: projected.groups };
const tag: NativeComponentTag = 'ki-button';
void [builtIn, invalid, props, tag, KimenThemeProvider, useKimenTheme];
`,
      );
      const tsc = fileURLToPath(new URL('../../node_modules/typescript/bin/tsc', import.meta.url));
      const common = ['--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022'];
      for (const conditions of [[], ['--customConditions', 'node']]) {
        await run(
          process.execPath,
          [
            tsc,
            ...common,
            '--module',
            'NodeNext',
            '--moduleResolution',
            'NodeNext',
            ...conditions,
            'identity.mts',
          ],
          { cwd },
        );
      }
      await writeFile(
        join(cwd, 'provider.mts'),
        `import { KimenThemeProvider, useKimenTheme } from '@kimen/react-native/theme';
import type { KimenThemeProviderProps, NativeComponentTag } from '@kimen/react-native/theme';
declare const props: KimenThemeProviderProps;
const tag: NativeComponentTag = 'ki-button';
void [props, tag, KimenThemeProvider, useKimenTheme];
`,
      );
      await run(
        process.execPath,
        [
          tsc,
          ...common,
          '--module',
          'esnext',
          '--moduleResolution',
          'bundler',
          '--jsx',
          'react-jsx',
          'App.tsx',
          'provider.mts',
        ],
        { cwd },
      );
    },
  );

  await t.test('S5: an app bundle includes just the three imported groups', async () => {
    const settings = {
      absWorkingDir: cwd,
      bundle: true,
      write: false,
      minify: true,
      metafile: true,
      platform: 'neutral',
      conditions: ['react-native'],
      external: ['react', 'react-native', 'react-native-svg'],
    };
    const { metafile } = await build({ ...settings, entryPoints: ['App.tsx'] });
    assert.deepEqual(
      Object.keys(metafile.inputs)
        .filter((file) => file.startsWith('dist/native/'))
        .sort(),
      ['ki-button.mjs', 'ki-card.mjs', 'ki-spinner.mjs', 'runtime.mjs', 'theme.mjs'].map(
        (file) => `dist/native/${file}`,
      ),
    );
    assert.ok(Object.keys(metafile.inputs).some((file) => file.endsWith('/dist/theme.js')));
    assert.ok(
      Object.keys(metafile.inputs).every(
        (file) => !file.includes('/dist/theme/') && !file.includes('/native-theme-builder'),
      ),
    );
    for (const file of ['theme.mjs', 'ki-button.mjs', 'ki-card.mjs', 'ki-spinner.mjs']) {
      const { outputFiles } = await build({ ...settings, entryPoints: [`dist/native/${file}`] });
      const bytes = gzipSync(outputFiles[0].contents, { level: 9 }).length;
      assert.ok(bytes < 10_000, `${file} occupies ${bytes} B gzip`);
      t.diagnostic(`${file}: ${bytes} B bundled-zlib gzip`);
    }
  });

  await t.test(
    'S1 S4: Jest renders the packed Button and Card and isolates theme groups',
    async () => {
      const different = cloneCompiled(compiled);
      for (const profile of Object.values(different.profiles)) {
        profile['ki-card-bg'] = { type: 'color', value: '#eaf2fe' };
      }
      const files = api.nativeThemeModules(different);
      const directory = join(cwd, 'dist/different');
      await mkdir(directory);
      for (const file of ['ki-card.mjs', 'runtime.mjs']) {
        await writeFile(join(directory, file), files.get(file));
      }
      await writeFile(join(cwd, 'expected-profiles.json'), JSON.stringify(renderProfiles));
      await copyFile(
        new URL('./fixtures/consumer-native-theme/paint.test.tsx.fixture', import.meta.url),
        join(cwd, 'paint.test.tsx'),
      );
      const presetRequire = createRequire(nativeRequire.resolve('@react-native/jest-preset'));
      await symlink(
        dirname(presetRequire.resolve('babel-jest/package.json')),
        join(cwd, 'node_modules/babel-jest'),
        'dir',
      );
      await writeFile(
        join(cwd, 'babel.config.cjs'),
        "module.exports = { presets: [require.resolve('@react-native/babel-preset')] };\n",
      );
      await writeFile(
        join(cwd, 'jest-resolver.cjs'),
        `const resolve = require(require('@react-native/jest-preset').resolver);
module.exports = (request, options) => resolve(request,
  request.startsWith('@kimen/react-native/')
    ? { ...options, conditions: [...options.conditions, 'import'] }
    : options);
`,
      );
      const config = {
        preset: '@react-native/jest-preset',
        resolver: '<rootDir>/jest-resolver.cjs',
        rootDir: cwd,
        testMatch: ['<rootDir>/paint.test.tsx'],
        transform: { '^.+\\.(js|mjs|ts|tsx)$': 'babel-jest' },
        transformIgnorePatterns: [
          'node_modules/\\.pnpm/(?!(?:react-native(?:[-+@])|@react-native\\+|@testing-library\\+react-native@|test-renderer@))',
          'node_modules/(?!\\.pnpm/|(?:jest-)?react-native|@react-native|@testing-library/react-native|test-renderer|@kimen/react-native)',
        ],
      };
      const configPath = join(cwd, 'jest.config.json');
      await writeFile(configPath, JSON.stringify(config));
      const { stderr } = await run(
        process.execPath,
        [nativeRequire.resolve('jest/bin/jest'), '--config', configPath, '--runInBand'],
        { cwd },
      );
      assert.match(stderr, /6 passed, 6 total/u);
    },
  );
});
