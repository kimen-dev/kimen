import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const tokensRoot = fileURLToPath(new URL('../../packages/tokens/', import.meta.url));
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');

test('resolves the token stylesheets imported by the Slider browser suite', async () => {
  const suite = new URL(
    '../../packages/elements/src/components/ki-slider/ki-slider.browser.spec.ts',
    import.meta.url,
  );
  const source = await readFile(suite, 'utf8');
  const resolve = createRequire(suite).resolve;
  const imports = [...source.matchAll(/from ['"](@kimen\/tokens\/css[^?'"]*)\?raw['"]/gu)];
  assert.ok(imports.length > 0);
  for (const [, specifier] of imports) assert.doesNotThrow(() => resolve(specifier), specifier);
});

test('token stylesheet exports resolve in TypeScript 6 and at runtime', async (t) => {
  const consumer = await mkdtemp(join(tmpdir(), 'kimen-token-css-'));
  t.after(() => rm(consumer, { recursive: true, force: true }));

  const scope = join(consumer, 'node_modules', '@kimen');
  await mkdir(scope, { recursive: true });
  await symlink(tokensRoot, join(scope, 'tokens'), 'junction');

  const sheets = {
    css: 'dist/css/tokens.css',
    'css/tokens.css': 'dist/css/tokens.css',
    'css/base': 'dist/css/base.css',
    'css/base.css': 'dist/css/base.css',
    'css/anchor-button': 'css/anchor-button.css',
    'css/anchor-button.css': 'css/anchor-button.css',
    'css/native-fields': 'css/native-fields.css',
    'css/native-fields.css': 'css/native-fields.css',
    'css/native-chip': 'css/native-chip.css',
    'css/native-chip.css': 'css/native-chip.css',
    'css/native-choices': 'css/native-choices.css',
    'css/native-choices.css': 'css/native-choices.css',
    'css/core': 'dist/css/core.css',
    'css/core.css': 'dist/css/core.css',
    'css/material3': 'dist/css/tokens.material3.css',
    'css/material3.css': 'dist/css/tokens.material3.css',
    'css/material3-fonts.css': 'css/material3-fonts.css',
    'css/onmars-fonts.css': 'css/onmars-fonts.css',
  };
  const componentSheets = (await readdir(join(tokensRoot, 'dist/css'))).filter(
    (sheet) => sheet.startsWith('ki-') && sheet.endsWith('.css'),
  );
  assert.ok(componentSheets.includes('ki-button.css'), 'the built component sheets are required');
  for (const sheet of componentSheets) {
    sheets[`css/${sheet.slice(0, -'.css'.length)}`] = `dist/css/${sheet}`;
    sheets[`css/${sheet}`] = `dist/css/${sheet}`;
  }

  const fixture = join(consumer, 'imports.mts');
  await writeFile(
    fixture,
    Object.keys(sheets)
      .map((subpath) => `import '@kimen/tokens/${subpath}';\n`)
      .join(''),
  );

  for (const [moduleResolution, module] of [
    ['bundler', 'esnext'],
    ['nodenext', 'nodenext'],
  ]) {
    await t.test(
      `type-checks side-effect imports with moduleResolution ${moduleResolution}`,
      async () => {
        await writeFile(
          join(consumer, 'tsconfig.json'),
          JSON.stringify({
            compilerOptions: { moduleResolution, module, noEmit: true, types: [] },
            files: ['imports.mts'],
          }),
        );
        // Leave noUncheckedSideEffectImports at the TypeScript default.
        const result = spawnSync(process.execPath, [tsc, '--pretty', 'false'], {
          cwd: consumer,
          encoding: 'utf8',
        });
        if (result.error) throw result.error;
        assert.equal(result.status, 0, result.stdout || result.stderr);
      },
    );
  }

  // `./css/ki-*` also matches `ki-button?raw`, so the export's declaration,
  // not the bundler's `*?raw` one, types a query import: it must stay text.
  await t.test('keeps bundler text queries typed as strings', async () => {
    // The bundler's ambient declarations, as vite/client ships them.
    await writeFile(
      join(consumer, 'bundler-env.d.ts'),
      [
        "declare module '*?raw' { const text: string; export default text; }",
        "declare module '*?inline' { const text: string; export default text; }",
        '',
      ].join('\n'),
    );
    await writeFile(
      join(consumer, 'queries.mts'),
      [
        "import button from '@kimen/tokens/css/ki-button?raw';",
        "import core from '@kimen/tokens/css/core.css?inline';",
        "import all from '@kimen/tokens/css?raw';",
        'export const texts: string[] = [button, core, all];',
        '',
      ].join('\n'),
    );
    await writeFile(
      join(consumer, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          moduleResolution: 'bundler',
          module: 'esnext',
          noEmit: true,
          strict: true,
          types: [],
        },
        files: ['bundler-env.d.ts', 'queries.mts'],
      }),
    );
    const result = spawnSync(process.execPath, [tsc, '--pretty', 'false'], {
      cwd: consumer,
      encoding: 'utf8',
    });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stdout || result.stderr);
  });

  await t.test('resolves both spellings to the intended CSS files', () => {
    const resolve = createRequire(fixture).resolve;
    for (const [subpath, sheet] of Object.entries(sheets)) {
      const specifier = `@kimen/tokens/${subpath}`;
      assert.equal(resolve(specifier), join(tokensRoot, sheet), specifier);
    }
  });
});
