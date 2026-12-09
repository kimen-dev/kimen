// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

import { sizeGateEsbuild } from './page-weight.mjs';

const { packageContentViolation } = await import(
  new URL('../../../scripts/lib/package-contents.mjs', import.meta.url).href
);
const { packedTarballSize } = await import(
  new URL('../../../scripts/lib/packed-tarball-size.mjs', import.meta.url).href
);
const { stagePackedFiles } = await import(
  new URL('../../../scripts/release/stage-package.mjs', import.meta.url).href
);
const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const packageRoot = fileURLToPath(new URL('../', import.meta.url));

test('S3: an isolated packed ESM consumer typechecks and renders, with zero hydrate code in a browser entry', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'kimen-ssr-packed-'));
  const run = (binary, args, directory = cwd) =>
    execFileSync(binary, args, {
      cwd: directory,
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    });
  try {
    const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
    const npmCache = ['--offline', '--cache', join(cwd, 'npm-cache')];
    // Staged as the release candidate stages it: what npm packs from source.
    const [source] = JSON.parse(
      run('npm', ['pack', '--dry-run', '--json', '--ignore-scripts', ...npmCache], packageRoot),
    );
    const staged = await stagePackedFiles(
      packageRoot,
      join(cwd, 'staged-elements'),
      manifest,
      manifest.version,
      source.files.map(({ path }) => path),
    );
    const [pack] = JSON.parse(
      run('npm', ['pack', staged, '--json', '--ignore-scripts', ...npmCache]),
    );
    const dependency = join(cwd, 'node_modules/@kimen/elements');
    await mkdir(dependency, { recursive: true });
    run('tar', ['-xf', pack.filename, '-C', dependency, '--strip-components', '1']);
    const contents = await Promise.all(
      pack.files.map(async ({ path }) => ({
        name: `package/${path}`,
        type: '0',
        bytes: await readFile(join(dependency, path)),
      })),
    );
    const packedSize = packedTarballSize(gunzipSync(await readFile(join(cwd, pack.filename))));
    assert.equal(packageContentViolation('@kimen/elements', contents, packedSize), undefined);

    await writeFile(
      join(cwd, 'consumer.mts'),
      `
import { renderToString, type SerializeDocumentOptions } from '@kimen/elements/hydrate';
const options: SerializeDocumentOptions = { serializeShadowRoot: 'declarative-shadow-dom' };
const result = await renderToString('<ki-badge tone="success">Ready</ki-badge>', options);
if (!result.html.includes('<template shadowrootmode="open">') || !result.html.includes('<style') || !result.html.includes('Ready</ki-badge>')) throw new Error('Missing styled badge');
`,
    );
    run(process.execPath, [
      join(workspace, 'node_modules/typescript/bin/tsc'),
      '--module',
      'nodenext',
      '--target',
      'es2022',
      '--strict',
      '--noEmit',
      '--types',
      'node',
      '--typeRoots',
      join(workspace, 'packages/react/node_modules/@types'),
      'consumer.mts',
    ]);
    run(process.execPath, ['consumer.mts']);
    assert.throws(
      () => run(process.execPath, ['-e', 'require("@kimen/elements/hydrate")']),
      /ERR_PACKAGE_PATH_NOT_EXPORTED/u,
    );
    const esbuild = sizeGateEsbuild(packageRoot);
    const bundle = (contents) =>
      esbuild.build({
        absWorkingDir: cwd,
        bundle: true,
        platform: 'browser',
        logLevel: 'silent',
        metafile: true,
        stdin: { contents, resolveDir: cwd },
        write: false,
      });
    const { metafile } = await bundle(
      "import { defineCustomElement } from '@kimen/elements/ki-badge'; defineCustomElement();",
    );
    assert.ok(Object.keys(metafile.inputs).every((input) => !input.includes('/hydrate/')));
    await assert.rejects(
      bundle("import { renderToString } from '@kimen/elements/hydrate'; renderToString('');"),
      /Could not resolve/u,
    );
  } finally {
    await rm(cwd, { force: true, recursive: true });
  }
});
