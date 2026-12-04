// @spec:302-native-dynamic-themes
import { execFileSync, spawnSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it, onTestFinished } from 'vitest';

import { bundleNativeEntry } from '../size.mjs';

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
  ];
  for (const file of files) cpSync(worktree(file), join(root, file), { recursive: true });
  for (const file of [
    'node_modules',
    `${tokens}/node_modules`,
    'packages/elements/src/components',
    'packages/elements/src/utils',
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

it('S1 S2 S4 projects an added registry theme while preserving existing CSS bytes', () => {
  const root = themeFixture('fixture', '{ light: orbitLightConfig, dark: orbitDarkConfig }');
  const run = (cwd, script) =>
    execFileSync(process.execPath, [script], { cwd: join(root, cwd), encoding: 'utf8' });
  const declarations = join(root, native, 'dist/types/react-native/src/generated/tokens');
  mkdirSync(declarations, { recursive: true });
  writeFileSync(join(declarations, 'onmars.d.ts'), 'kept for incremental tsc');
  writeFileSync(join(declarations, 'removed-theme.d.ts'), 'orphan declaration');
  run(tokens, 'build.mjs');
  run(native, 'scripts/tokens/generate-theme.mjs');
  expect(readdirSync(declarations)).toEqual(['onmars.d.ts']);
  expect(readFileSync(join(declarations, 'onmars.d.ts'), 'utf8')).toBe('kept for incremental tsc');

  const css = join(root, tokens, 'dist/css');
  const existingCss = worktree(tokens, 'dist/css');
  expect(readdirSync(css).sort()).toEqual(
    [...readdirSync(existingCss), 'tokens.fixture.css'].sort(),
  );
  for (const file of readdirSync(existingCss)) {
    expect(readFileSync(join(css, file)).equals(readFileSync(join(existingCss, file))), file).toBe(
      true,
    );
  }
  const sources = join(root, native, 'src/generated');
  expect(readFileSync(join(sources, 'tokens/fixture.ts'), 'utf8')).toContain(
    'createTheme("fixture"',
  );
  expect(readFileSync(join(sources, 'tokens/fixture/ki-button.ts'), 'utf8')).toContain(
    'createGroup("fixture", "ki-button"',
  );
  const { exports } = read(join(root, native, 'package.json'));
  expect(exports['./theme/fixture']).toEqual({
    types: './dist/types/react-native/src/generated/tokens/fixture.d.ts',
    import: './dist/theme/fixture.js',
  });
  expect(exports['./theme/fixture/ki-button']).toEqual({
    types: './dist/types/react-native/src/generated/tokens/fixture/ki-button.d.ts',
    import: './dist/theme/fixture/ki-button.js',
  });
  const expectedNames = readdirSync(css)
    .filter((file) => /^tokens\.[a-z0-9-]+\.css$/u.test(file))
    .map((file) => file.split('.')[1]);
  const types = readFileSync(join(sources, 'theme-types.ts'), 'utf8');
  const union = /^export type NativeThemeName = (.+);$/mu.exec(types)?.[1];
  expect(
    union
      ?.split(' | ')
      .map((name) => JSON.parse(name))
      .sort(),
  ).toEqual(['onmars', ...expectedNames].sort());
}, 60_000);

it('S5 bundles a semantic selector and component groups without unrelated theme data', () => {
  const { exports } = read(worktree(native, 'package.json'));
  const keys = Object.keys(exports);
  const themes = [
    'onmars',
    ...readdirSync(worktree(tokens, 'dist/css'))
      .filter((file) => /^tokens\.[a-z0-9-]+\.css$/u.test(file))
      .map((file) => file.split('.')[1]),
  ];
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
