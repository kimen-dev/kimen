// @spec:302-native-dynamic-themes
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';
import { expect, it, onTestFinished } from 'vitest';

import { themeRegistry } from '../../../tokens/style-dictionary.config.mjs';
import { bundleNativePackage } from '../build.mjs';
import { bundleNativeEntry } from '../size.mjs';
import cssReference from './fixtures/css-reference.json' with { type: 'json' };

const workspace = fileURLToPath(new URL('../../../../', import.meta.url));
const tokens = 'packages/tokens';
const native = 'packages/react-native';
const worktree = (...paths) => join(workspace, ...paths);
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

function themeFixture(entry, composition) {
  const root = mkdtempSync(join(tmpdir(), 'kimen-theme-fixture-'));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  const files = [
    `${tokens}/build.mjs`,
    `${tokens}/package.json`,
    `${tokens}/scripts`,
    `${tokens}/style-dictionary.config.mjs`,
    `${tokens}/tokens`,
    `${native}/native-components.json`,
    `${native}/package.json`,
    `${native}/scripts/tokens`,
    'scripts/gates/check-tokens.mjs',
  ];
  for (const file of files) cpSync(worktree(file), join(root, file), { recursive: true });
  for (const file of [
    'node_modules',
    `${tokens}/node_modules`,
    'packages/elements/src',
    'packages/animation/src/player',
    'scripts/lib',
  ]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    symlinkSync(worktree(file), join(root, file), 'dir');
  }
  appendFileSync(
    join(root, tokens, 'style-dictionary.config.mjs'),
    `\nthemeRegistry[${JSON.stringify(entry)}] = ${composition};\n`,
  );
  return root;
}

const malformedThemes = [
  { entry: 'incomplete', composition: '{ light: lightConfig }', message: /incomplete.*dark/u },
  {
    entry: 'invalid:name',
    composition: '{ light: lightConfig, dark: darkConfig }',
    message: /invalid:name/u,
  },
];

const generators = [
  { project: tokens, script: 'build.mjs', outputs: ['dist', 'generated'] },
  { project: native, script: 'scripts/tokens/generate-theme.mjs', outputs: ['src', 'dist'] },
];

it.each(
  malformedThemes.flatMap((theme) => generators.map((generator) => ({ ...theme, ...generator }))),
)(
  'S1 rejects $entry before $project writes outputs',
  ({ entry, composition, message, project, script, outputs }) => {
    const root = themeFixture(entry, composition);
    const cwd = join(root, project);
    const manifestPath = join(cwd, 'package.json');
    const before = readFileSync(manifestPath, 'utf8');
    const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(outputs.filter((output) => existsSync(join(cwd, output)))).toEqual([]);
    expect(readFileSync(manifestPath, 'utf8')).toBe(before);
    expect(result.stderr).toMatch(message);
  },
  60_000,
);

const translucentSurfaces = [
  {
    scheme: 'light',
    config: 'lightConfig',
    mode: 'default',
    value: '#ffffff80',
    overrides: { surface: { base: { $type: 'color', $value: '#ffffff80' } } },
  },
  {
    scheme: 'dark',
    config: 'darkConfig',
    mode: 'contrast-more',
    value: '#00000080',
    overrides: {
      surface: { base: { $type: 'color', $value: '{ki.outline.control}' } },
      outline: { control: { $type: 'color', $value: '#eeeeee' } },
      'contrast-more': { outline: { control: { $type: 'color', $value: '#00000080' } } },
    },
  },
  {
    scheme: 'light',
    config: 'lightConfig',
    mode: 'reduced-transparency',
    value: '#ffffff40',
    overrides: {
      surface: {
        base: { $type: 'color', $value: '{ki.outline.control}' },
        'info-tint': { $type: 'color', $value: '#ffffff' },
      },
      outline: { control: { $type: 'color', $value: '{ki.surface.info-tint}' } },
      'reduced-transparency': { surface: { 'info-tint': { $type: 'color', $value: '#ffffff40' } } },
      // More contrast also activates reduced transparency. Replace the alias in that mode.
      'contrast-more': { outline: { control: { $type: 'color', $value: '#ffffff' } } },
    },
  },
];

it.each(
  translucentSurfaces.flatMap((surface) =>
    generators.map((generator) => ({ ...surface, ...generator })),
  ),
)(
  'S6 rejects a translucent $scheme $mode surface before $project writes outputs',
  ({ scheme, config, mode, value, overrides, project, script, outputs }) => {
    const root = themeFixture(
      'translucent',
      `{
      light: lightConfig,
      dark: darkConfig,
      ${scheme}: { ...${config}, include: [...${config}.include, ...${config}.source], source: ['tokens/translucent.tokens.json'] },
    }`,
    );
    writeFileSync(
      join(root, tokens, 'tokens/translucent.tokens.json'),
      JSON.stringify({ ki: overrides }),
    );
    const cwd = join(root, project);
    const manifestPath = join(cwd, 'package.json');
    const before = readFileSync(manifestPath, 'utf8');
    const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`"translucent" ${scheme} ${mode}`);
    expect(result.stderr).toContain(`ki-surface-base must be opaque, got "${value}"`);
    expect(outputs.filter((output) => existsSync(join(cwd, output)))).toEqual([]);
    expect(readFileSync(manifestPath, 'utf8')).toBe(before);
  },
  60_000,
);

function consumerThemeFixture() {
  const root = themeFixture(
    'fixture',
    `{
      light: { ...lightConfig, include: [...lightConfig.include, ...lightConfig.source], source: ['tokens/fixture.light.tokens.json'] },
      dark: { ...darkConfig, include: [...darkConfig.include, ...darkConfig.source], source: ['tokens/fixture.dark.tokens.json', 'tokens/component/button.fixture.tokens.json'] },
    }`,
  );
  const palettes = {
    light: {
      color: '{ki.color.info.100}',
      button: '{ki.color.success.800}',
    },
    dark: {
      color: '{ki.color.info.800}',
      button: '{ki.color.success.100}',
    },
  };
  for (const [scheme, { color, button }] of Object.entries(palettes)) {
    const component = {
      md: { height: { $type: 'dimension', $value: '{ki.space.13xl}' } },
      primary: { neutral: { rest: { bg: { $type: 'color', $value: button } } } },
    };
    writeFileSync(
      join(root, tokens, `tokens/fixture.${scheme}.tokens.json`),
      JSON.stringify({
        ki: {
          surface: { base: { $type: 'color', $value: color } },
          ...(scheme === 'light' ? { button: component } : {}),
        },
      }),
    );
    if (scheme === 'dark') {
      writeFileSync(
        join(root, tokens, 'tokens/component/button.fixture.tokens.json'),
        JSON.stringify({ ki: { button: component } }),
      );
    }
  }
  return root;
}

function run(cwd, script, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  expect(result.status, result.error?.message ?? `${result.stdout}${result.stderr}`).toBe(0);
  return result.stdout;
}
const tsc = worktree('node_modules/typescript/bin/tsc');

it('S1 generates private immutable contrast endpoints from the DTCG primitives', async () => {
  const root = consumerThemeFixture();
  const primitivesFile = join(root, tokens, 'tokens/primitive.tokens.json');
  const primitives = read(primitivesFile);
  primitives.ki.color.black['100'].$value = '#000';
  primitives.ki.color.white['100'].$value = '#FFF';
  writeFileSync(primitivesFile, JSON.stringify(primitives));

  const cwd = join(root, native);
  run(cwd, 'scripts/tokens/generate-theme.mjs');
  const generated = join(cwd, 'src/generated/contrast-endpoints.ts');
  expect(existsSync(generated)).toBe(true);
  const { contrastEndpoints } = await import(pathToFileURL(generated).href);
  expect(contrastEndpoints).toEqual({ black: '#000', white: '#FFF' });
  expect(Object.isFrozen(contrastEndpoints)).toBe(true);
  expect(JSON.stringify(read(join(cwd, 'package.json')).exports)).not.toContain(
    'contrast-endpoints',
  );
}, 60_000);

function assertReferenceCss(directory) {
  for (const [file, referenceHash] of Object.entries(cssReference.sha256)) {
    // Keep intentional palette and Workflow corrections pinned to their own bytes.
    const hash =
      cssReference.buttonSurfaceContrast[file] ??
      cssReference.workflowShape[file] ??
      cssReference.workflowPortDiameter[file] ??
      referenceHash;
    const actual = createHash('sha256')
      .update(readFileSync(join(directory, file)))
      .digest('hex');
    if (actual !== hash)
      throw new Error(`CSS reference mismatch at ${cssReference.revision}: ${file}`);
  }
}

it('S1 adding a theme preserves the fixed web stylesheet reference', async () => {
  const root = consumerThemeFixture();
  const config = join(root, tokens, 'style-dictionary.config.mjs');
  appendFileSync(config, '\nthemeRegistry.review = themeRegistry.fixture;\n');
  run(join(root, tokens), 'build.mjs');

  const css = join(root, tokens, 'dist/css');
  const { themeRegistry: registered } = await import(pathToFileURL(config).href);
  const themeFiles = Object.keys(registered)
    .filter((name) => name !== 'onmars')
    .map((name) => `tokens.${name}.css`);
  const baseFiles = Object.keys(cssReference.sha256).filter(
    (file) => !/^tokens\.[a-z0-9-]+\.css$/u.test(file),
  );
  expect(readdirSync(css).sort()).toEqual([...baseFiles, ...themeFiles].sort());
  assertReferenceCss(css);

  // The verifier catches a byte change even if both local builds would emit it.
  for (const file of ['base.css', 'ki-workflow-node.css']) {
    const path = join(css, file);
    const original = readFileSync(path);
    appendFileSync(path, '/* changed CSS */\n');
    expect(() => assertReferenceCss(css)).toThrow(
      `CSS reference mismatch at ${cssReference.revision}: ${file}`,
    );
    writeFileSync(path, original);
  }
}, 60_000);

it('S2 S4 builds an added registry theme and resolves its JS and types from a consumer', () => {
  const root = consumerThemeFixture();
  run(join(root, tokens), 'build.mjs');
  expect(run(root, 'scripts/gates/check-tokens.mjs')).toMatch(/PASS tokens: \d+ compositions/u);
  const cwd = join(root, native);
  for (const file of [
    'tsconfig.json',
    'shared-modules.json',
    'wave-contract-adaptations.json',
    'src',
    'scripts',
  ]) {
    cpSync(worktree(native, file), join(cwd, file), { recursive: true });
  }
  const elementsSource = 'packages/elements/src';
  rmSync(join(root, elementsSource));
  cpSync(worktree(elementsSource), join(root, elementsSource), { recursive: true });
  const catalogSource = 'packages/catalog/src';
  cpSync(worktree(catalogSource), join(root, catalogSource), { recursive: true });
  cpSync(worktree('tsconfig.base.json'), join(root, 'tsconfig.base.json'));
  for (const file of [
    `${native}/node_modules`,
    'packages/catalog/node_modules',
    'packages/elements/dist',
    'packages/elements/generated',
    'packages/elements/icons',
  ]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    symlinkSync(worktree(file), join(root, file), 'dir');
  }

  const declarations = join(cwd, 'dist/types/react-native/src/generated/tokens');
  mkdirSync(declarations, { recursive: true });
  writeFileSync(join(declarations, 'onmars.d.ts'), 'kept for incremental tsc');
  writeFileSync(join(declarations, 'removed-theme.d.ts'), 'orphan declaration');
  run(cwd, 'scripts/tokens/generate-theme.mjs');
  expect(readdirSync(declarations)).toEqual(['onmars.d.ts']);
  expect(readFileSync(join(declarations, 'onmars.d.ts'), 'utf8')).toBe('kept for incremental tsc');
  run(cwd, 'scripts/generate.mjs');
  run(cwd, tsc, '-p', 'tsconfig.json');
  run(cwd, 'scripts/build.mjs');
  expect(existsSync(join(declarations, '../contrast-endpoints.d.ts'))).toBe(true);

  const { exports } = read(join(cwd, 'package.json'));
  const tags = Object.keys(read(join(cwd, 'native-components.json')));
  const fixtureExports = Object.entries(exports).filter(
    ([entry]) => entry === './theme/fixture' || entry.startsWith('./theme/fixture/'),
  );
  expect(fixtureExports.map(([entry]) => entry).sort()).toEqual(
    ['./theme/fixture', ...tags.map((tag) => `./theme/fixture/${tag}`)].sort(),
  );
  for (const [, targets] of fixtureExports) {
    for (const target of Object.values(targets)) {
      expect(existsSync(join(cwd, target)), target).toBe(true);
    }
  }

  writeFileSync(
    join(cwd, 'consumer.mts'),
    `
    import type { NativeThemeName } from '@kimen/react-native/theme';
    import { selectNativeTheme } from '@kimen/react-native/theme/fixture';
    import { tokens } from '@kimen/react-native/theme/fixture/ki-button';
    const name: NativeThemeName = 'fixture';
    const light = selectNativeTheme({ scheme: 'light' });
    const dark = selectNativeTheme({ scheme: 'dark' });
    console.log(JSON.stringify({
      themes: [light.theme, dark.theme, name, tokens.theme],
      component: tokens.component,
      light: light.tokens['ki-surface-base'],
      dark: dark.tokens['ki-surface-base'],
      button: [light.scheme, dark.scheme].map(scheme => {
        const values = tokens.select({ scheme });
        return [values['ki-button-md-height'], values['ki-button-primary-neutral-rest-bg']];
      }),
    }));
  `,
  );
  run(
    cwd,
    tsc,
    '--ignoreConfig',
    '--strict',
    '--skipLibCheck',
    '--module',
    'nodenext',
    '--target',
    'es2022',
    'consumer.mts',
  );
  const actual = JSON.parse(run(cwd, 'consumer.mjs'));
  expect(actual).toMatchObject({
    themes: ['fixture', 'fixture', 'fixture', 'fixture'],
    component: 'ki-button',
    light: '#dff3ff',
    dark: '#085268',
    button: [
      [44, '#265526'],
      [44, '#e3f6e2'],
    ],
  });

  const types = readFileSync(join(declarations, '../theme-types.d.ts'), 'utf8');
  const union = /^export type NativeThemeName = (.+);$/mu.exec(types)?.[1];
  expect(
    union
      ?.split(' | ')
      .map((name) => JSON.parse(name))
      .sort(),
  ).toEqual([...Object.keys(themeRegistry), 'fixture'].sort());
}, 90_000);

it('S5 bundles a semantic selector and component groups without unrelated theme data', () => {
  const { exports } = read(worktree(native, 'package.json'));
  const keys = Object.keys(exports);
  const themes = Object.keys(themeRegistry);
  for (const theme of themes) {
    const selector = `./theme/${theme}`;
    const groups = keys.filter((entry) => entry.startsWith(`${selector}/`));
    expect(groups.length).toBeGreaterThan(0);
    for (const entry of [selector, ...groups]) {
      const { metafile, outputFiles } = bundleNativeEntry(entry, { metafile: true });
      const inputs = Object.keys(metafile.inputs);
      const themeInputs = inputs.filter((file) => file.startsWith('dist/theme/'));
      expect(themeInputs).toEqual([`dist${entry.slice(1)}.js`]);
      const bundle = outputFiles[0].text;
      for (const other of themes.filter((name) => name !== theme)) {
        expect(bundle).not.toContain(JSON.stringify(other));
      }
    }
  }
});

async function buildConsumerPackage(plugins = []) {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'kimen-theme-consumer-')));
  onTestFinished(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(worktree(native, 'package.json'), join(directory, 'package.json'));
  const { metafile } = await bundleNativePackage({ outdir: join(directory, 'dist'), plugins });
  return {
    directory,
    outputs: new Map(
      Object.entries(metafile.outputs).map(([file, output]) => [
        relative(directory, resolve(worktree(native), file)),
        output,
      ]),
    ),
  };
}

function bundleThemeConsumer(directory, theme, extra = '') {
  const pkg = read(join(directory, 'package.json'));
  return buildSync({
    absWorkingDir: directory,
    bundle: true,
    minify: true,
    write: false,
    format: 'esm',
    splitting: true,
    outdir: 'consumer',
    platform: 'neutral',
    jsx: 'automatic',
    tsconfigRaw: {},
    external: Object.keys(pkg.peerDependencies),
    metafile: true,
    stdin: {
      sourcefile: 'app.tsx',
      loader: 'tsx',
      resolveDir: directory,
      contents: `
        import { KimenThemeProvider } from '@kimen/react-native/theme';
        import { KiButton } from '@kimen/react-native/ki-button';
        import { selectNativeTheme } from '@kimen/react-native/theme/${theme}';
        import { tokens as button } from '@kimen/react-native/theme/${theme}/ki-button';
        import { tokens as spinner } from '@kimen/react-native/theme/${theme}/ki-spinner';
        ${extra}
        export function App() {
          return <KimenThemeProvider theme={selectNativeTheme} groups={[button, spinner]}>
            <KiButton>Save</KiButton>
          </KimenThemeProvider>;
        }
      `,
    },
  });
}

function reachedInputs(metafile) {
  const entry = Object.keys(metafile.outputs).find(
    (file) => metafile.outputs[file].entryPoint === 'app.tsx',
  );
  if (!entry) throw new Error('Missing theme consumer entry in the esbuild metafile');

  const outputs = new Set([entry]);
  const files = new Set();
  for (const file of outputs) {
    const { imports, inputs } = metafile.outputs[file];
    for (const dependency of imports) {
      if (!dependency.external) outputs.add(dependency.path);
    }
    for (const [input, { bytesInOutput }] of Object.entries(inputs)) {
      if (bytesInOutput > 0) files.add(input);
    }
  }
  return files;
}

function assertConsumerTheme({ metafile }, theme, packageOutputs) {
  const prefix = 'src/generated/tokens/';
  const sources = new Set();
  // The consumer sees package entries and chunks. Their build metadata names the sources.
  for (const file of reachedInputs(metafile)) {
    for (const [source, { bytesInOutput }] of Object.entries(
      packageOutputs.get(file)?.inputs ?? {},
    )) {
      if (source.startsWith(prefix) && bytesInOutput > 0) sources.add(source);
    }
  }
  const actual = [...sources].sort();
  const expected = [
    `${prefix}${theme}.ts`,
    `${prefix}${theme}/ki-button.ts`,
    `${prefix}${theme}/ki-spinner.ts`,
  ].sort();
  if (actual.join('\n') !== expected.join('\n')) {
    throw new Error(`Expected only the ${theme} consumer palette, got ${actual.join(', ')}`);
  }
}

it('S5 a provider and button consumer bundle emits only its selected palette', async () => {
  const { directory, outputs } = await buildConsumerPackage();
  for (const theme of Object.keys(themeRegistry)) {
    assertConsumerTheme(bundleThemeConsumer(directory, theme), theme, outputs);
  }
});

it('S5 the consumer probe detects a second live palette', async () => {
  const { directory, outputs } = await buildConsumerPackage();
  const [theme, other] = Object.keys(themeRegistry);
  const leaked = bundleThemeConsumer(
    directory,
    theme,
    `import { selectNativeTheme as alternate } from '@kimen/react-native/theme/${other}';
     export const secondPalette = alternate();`,
  );
  expect(() => assertConsumerTheme(leaked, theme, outputs)).toThrow(
    `src/generated/tokens/${other}.ts`,
  );
});

it('S5 detects a foreign provider fallback in a shared chunk', async () => {
  const fallback = 'src/generated/tokens/material3.ts';
  const providerFallback = {
    name: 'provider-fallback',
    setup(builder) {
      builder.onLoad({ filter: /\/src\/theme\.tsx$/ }, ({ path }) => ({
        loader: 'tsx',
        resolveDir: dirname(path),
        contents: `import { selectNativeTheme as fallback } from './generated/tokens/material3.js';\n${readFileSync(
          path,
          'utf8',
        ).replaceAll('  theme,\n  scheme,', '  theme = fallback,\n  scheme,')}`,
      }));
    },
  };
  const { directory, outputs } = await buildConsumerPackage([providerFallback]);
  const app = bundleThemeConsumer(
    directory,
    'onmars',
    `
    export const loadProvider = () => import('@kimen/react-native/theme');
  `,
  );
  const inputs = reachedInputs(app.metafile);
  expect(inputs.has('dist/theme/material3.js')).toBe(false);
  expect(
    [...inputs].some(
      (file) =>
        file.startsWith('dist/chunks/') && outputs.get(file)?.inputs[fallback]?.bytesInOutput > 0,
    ),
  ).toBe(true);
  expect(() => assertConsumerTheme(app, 'onmars', outputs)).toThrow(fallback);
});
