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
import cssReference from './fixtures/css-reference.json' with { type: 'json' };
import { toPosixPath } from './paths.mjs';

const workspace = fileURLToPath(new URL('../../../../', import.meta.url));
const tokens = 'packages/tokens';
const native = 'packages/react-native';
const worktree = (...paths) => join(workspace, ...paths);
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

function unusedThemeName(preferred, registry = themeRegistry) {
  const unused = preferred.find((name) => !Object.hasOwn(registry, name));
  if (unused !== undefined) return unused;
  const base = preferred.at(-1);
  let suffix = 1;
  while (Object.hasOwn(registry, `${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

function registerFixtureTheme(root, entry, composition) {
  const key = JSON.stringify(entry);
  const diagnostic = JSON.stringify(`Fixture theme ${entry} is already registered`);
  appendFileSync(
    join(root, tokens, 'style-dictionary.config.mjs'),
    `\nif (Object.hasOwn(themeRegistry, ${key})) throw new Error(${diagnostic});\nthemeRegistry[${key}] = ${composition};\n`,
  );
}

function themeFixture(entry, composition) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'kimen-theme-fixture-')));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  const files = [
    `${tokens}/build.mjs`,
    `${tokens}/package.json`,
    `${tokens}/scripts`,
    `${tokens}/style-dictionary.config.mjs`,
    `${tokens}/theme-checker`,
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
  registerFixtureTheme(root, entry, composition);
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
    const root = themeFixture(unusedThemeName([entry]), composition);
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
    const name = unusedThemeName(['translucent']);
    const source = `tokens/${name}.tokens.json`;
    const root = themeFixture(
      name,
      `{
      light: lightConfig,
      dark: darkConfig,
      ${scheme}: { ...${config}, include: [...${config}.include, ...${config}.source], source: [${JSON.stringify(source)}] },
    }`,
    );
    writeFileSync(join(root, tokens, source), JSON.stringify({ ki: overrides }));
    const cwd = join(root, project);
    const manifestPath = join(cwd, 'package.json');
    const before = readFileSync(manifestPath, 'utf8');
    const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`${JSON.stringify(name)} ${scheme} ${mode}`);
    expect(result.stderr).toContain(`ki-surface-base must be opaque, got "${value}"`);
    expect(outputs.filter((output) => existsSync(join(cwd, output)))).toEqual([]);
    expect(readFileSync(manifestPath, 'utf8')).toBe(before);
  },
  60_000,
);

function consumerThemeFixture(name = unusedThemeName(['fixture'])) {
  const root = themeFixture(
    name,
    `{
      light: { ...lightConfig, include: [...lightConfig.include, ...lightConfig.source], source: ['tokens/${name}.light.tokens.json'] },
      dark: { ...darkConfig, include: [...darkConfig.include, ...darkConfig.source], source: ['tokens/${name}.dark.tokens.json', 'tokens/component/button.${name}.tokens.json'] },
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
      join(root, tokens, `tokens/${name}.${scheme}.tokens.json`),
      JSON.stringify({
        ki: {
          surface: { base: { $type: 'color', $value: color } },
          ...(scheme === 'light' ? { button: component } : {}),
        },
      }),
    );
    if (scheme === 'dark') {
      writeFileSync(
        join(root, tokens, `tokens/component/button.${name}.tokens.json`),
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

it('S3 retains current theme groups using Windows relative paths', () => {
  const root = themeFixture(
    unusedThemeName(['portable-paths']),
    '{ light: lightConfig, dark: darkConfig }',
  );
  const cwd = join(root, native);
  const sources = join(cwd, 'src/generated/tokens');
  const declarations = join(cwd, 'dist/types/react-native/src/generated/tokens');
  for (const directory of [sources, declarations]) {
    mkdirSync(join(directory, 'onmars'), { recursive: true });
  }
  writeFileSync(join(sources, 'onmars/removed.ts'), 'stale source');
  writeFileSync(join(declarations, 'onmars/ki-button.d.ts'), 'current declaration');
  writeFileSync(join(declarations, 'onmars/removed.d.ts'), 'stale declaration');

  writeFileSync(
    join(cwd, 'windows-relative.mjs'),
    `
    import { syncBuiltinESMExports } from 'node:module';
    import path from 'node:path';
    const relative = path.relative;
    path.relative = (from, to) => path.basename(from) === 'tokens'
      && path.basename(path.dirname(from)) === 'generated'
        ? path.win32.relative(from, to)
        : relative(from, to);
    syncBuiltinESMExports();
  `,
  );
  run(cwd, '--import', './windows-relative.mjs', 'scripts/tokens/generate-theme.mjs');
  expect(existsSync(join(sources, 'onmars/ki-button.ts'))).toBe(true);
  expect(readFileSync(join(declarations, 'onmars/ki-button.d.ts'), 'utf8')).toBe(
    'current declaration',
  );
  expect(existsSync(join(sources, 'onmars/removed.ts'))).toBe(false);
  expect(existsSync(join(declarations, 'onmars/removed.d.ts'))).toBe(false);
}, 60_000);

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
    // Keep intentional stylesheet changes pinned to their own bytes.
    const hash =
      cssReference.componentReview016[file] ??
      cssReference.componentReview015[file] ??
      cssReference.nativeReview[file] ??
      cssReference.windowsTrain[file] ??
      cssReference.decisionsTrain[file] ??
      cssReference.designReview[file] ??
      cssReference.train013Components[file] ??
      cssReference.meterSparklineBars[file] ??
      cssReference.appShellAside[file] ??
      cssReference.closedOverlays[file] ??
      cssReference.switchOffThumb[file] ??
      cssReference.topNavDivider[file] ??
      cssReference.designTrain[file] ??
      cssReference.train3TokenStylesheets[file] ??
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
  const name = unusedThemeName(['fixture']);
  const root = consumerThemeFixture(name);
  const config = join(root, tokens, 'style-dictionary.config.mjs');
  const sibling = unusedThemeName(['review'], { ...themeRegistry, [name]: true });
  registerFixtureTheme(root, sibling, `themeRegistry[${JSON.stringify(name)}]`);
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

function consumerFixtureName(registry) {
  // Scheme names are valid registry names and already occur in selector bundles.
  return unusedThemeName(['light', 'dark', 'fixture'], registry);
}

it('S2 allocates a unique consumer fixture when all preferred names are registered', () => {
  const registered = Object.fromEntries(
    ['light', 'dark', 'fixture', 'fixture-1'].map((name) => [name, themeRegistry.onmars]),
  );
  const name = consumerFixtureName(registered);
  expect(Object.hasOwn(registered, name)).toBe(false);
  expect(name).toBe('fixture-2');
});

it('S2 refuses to replace a fixture registration in the temporary registry', async () => {
  const name = unusedThemeName(['duplicate-fixture']);
  const root = themeFixture(name, '{ light: lightConfig, dark: darkConfig }');
  registerFixtureTheme(root, name, '{ light: darkConfig, dark: lightConfig }');
  const config = pathToFileURL(join(root, tokens, 'style-dictionary.config.mjs')).href;
  await expect(import(config)).rejects.toThrow(`Fixture theme ${name} is already registered`);
});

it('S2 S4 S5 builds, imports, and isolates an added registry theme', async () => {
  const name = consumerFixtureName(themeRegistry);
  const root = consumerThemeFixture(name);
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
  run(
    cwd,
    '--input-type=module',
    '--eval',
    `
    import { writeFile } from 'node:fs/promises';
    import { bundleNativePackage } from './scripts/build.mjs';
    const { metafile } = await bundleNativePackage();
    await writeFile('bundle-outputs.json', JSON.stringify(metafile.outputs));
  `,
  );
  const outputs = new Map(
    Object.entries(read(join(cwd, 'bundle-outputs.json'))).map(([path, output]) => [
      toPosixPath(path),
      output,
    ]),
  );
  expect(existsSync(join(declarations, '../contrast-endpoints.d.ts'))).toBe(true);

  const { exports } = read(join(cwd, 'package.json'));
  const tags = Object.keys(read(join(cwd, 'native-components.json')));
  const fixtureExports = Object.entries(exports).filter(
    ([entry]) => entry === `./theme/${name}` || entry.startsWith(`./theme/${name}/`),
  );
  expect(fixtureExports.map(([entry]) => entry).sort()).toEqual(
    [`./theme/${name}`, ...tags.map((tag) => `./theme/${name}/${tag}`)].sort(),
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
    import { selectNativeTheme } from '@kimen/react-native/theme/${name}';
    import { tokens } from '@kimen/react-native/theme/${name}/ki-button';
    const name: NativeThemeName = ${JSON.stringify(name)};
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
    themes: [name, name, name, name],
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
  ).toEqual([...Object.keys(themeRegistry), name].sort());
  const { themeRegistry: registered } = await import(
    pathToFileURL(join(root, tokens, 'style-dictionary.config.mjs')).href
  );
  assertThemeEntries(cwd, registered, outputs);
  assertConsumerTheme(bundleThemeConsumer(cwd, name), name, outputs);
}, 90_000);

const palettePrefix = 'src/generated/tokens/';

function assertThemeEntries(directory, registry, packageOutputs) {
  const { exports, name } = read(join(directory, 'package.json'));
  const keys = Object.keys(exports);
  for (const theme of Object.keys(registry)) {
    const selector = `./theme/${theme}`;
    const groups = keys.filter((entry) => entry.startsWith(`${selector}/`));
    expect(groups.length).toBeGreaterThan(0);
    for (const entry of [selector, ...groups]) {
      const { metafile } = bundleConsumer(
        directory,
        `export * from ${JSON.stringify(name + entry.slice(1))};`,
      );
      const source = `${palettePrefix}${entry.slice('./theme/'.length)}.ts`;
      expect(paletteSources(metafile, packageOutputs), entry).toEqual([source]);
    }
  }
}

it('S5 bundles a semantic selector and component groups without unrelated theme data', async () => {
  const { directory, outputs } = await buildConsumerPackage();
  assertThemeEntries(directory, themeRegistry, outputs);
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
        toPosixPath(relative(directory, resolve(worktree(native), file))),
        output,
      ]),
    ),
  };
}

function bundleConsumer(directory, contents) {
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
      contents,
    },
  });
}

function bundleThemeConsumer(directory, theme, extra = '') {
  return bundleConsumer(
    directory,
    `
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
  );
}

function reachedInputs(metafile) {
  const byPath = new Map(
    Object.entries(metafile.outputs).map(([path, output]) => [toPosixPath(path), output]),
  );
  const entry = [...byPath].find(([, output]) => output.entryPoint === 'app.tsx')?.[0];
  if (!entry) throw new Error('Missing theme consumer entry in the esbuild metafile');

  const outputs = new Set([entry]);
  const files = new Set();
  for (const file of outputs) {
    const { imports, inputs } = byPath.get(file);
    for (const dependency of imports) {
      if (!dependency.external) outputs.add(toPosixPath(dependency.path));
    }
    for (const [input, { bytesInOutput }] of Object.entries(inputs)) {
      if (bytesInOutput > 0) files.add(toPosixPath(input));
    }
  }
  return files;
}

function paletteSources(metafile, packageOutputs) {
  const sources = new Set();
  // The consumer sees package entries and chunks. Their build metadata names the sources.
  for (const file of reachedInputs(metafile)) {
    for (const [source, { bytesInOutput }] of Object.entries(
      packageOutputs.get(file)?.inputs ?? {},
    )) {
      const path = toPosixPath(source);
      if (path.startsWith(palettePrefix) && bytesInOutput > 0) sources.add(path);
    }
  }
  return [...sources].sort();
}

function assertConsumerTheme({ metafile }, theme, packageOutputs) {
  const actual = paletteSources(metafile, packageOutputs);
  const selector = `${palettePrefix}${theme}`;
  const expected = [
    `${selector}.ts`,
    `${selector}/ki-button.ts`,
    `${selector}/ki-spinner.ts`,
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
      builder.onLoad({ filter: /theme\.tsx$/ }, ({ path }) => {
        if (!toPosixPath(path).endsWith('/src/theme.tsx')) return undefined;
        return {
          loader: 'tsx',
          resolveDir: dirname(path),
          contents: `import { selectNativeTheme as fallback } from './generated/tokens/material3.js';\n${readFileSync(
            path,
            'utf8',
          ).replaceAll('  theme,\n  scheme,', '  theme = fallback,\n  scheme,')}`,
        };
      });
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
        file.startsWith('dist/chunks/') &&
        Object.entries(outputs.get(file)?.inputs ?? {}).some(
          ([source, input]) => toPosixPath(source) === fallback && input.bytesInOutput > 0,
        ),
    ),
  ).toBe(true);
  expect(() => assertConsumerTheme(app, 'onmars', outputs)).toThrow(fallback);
});
