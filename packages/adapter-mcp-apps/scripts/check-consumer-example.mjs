import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const root = new URL('../../../', import.meta.url);
const guide = new URL('site/docs/src/content/docs/guides/your-components.mdx', root);

export async function unpackWorkspacePackage(name, tarballs, consumer) {
  const cwd = fileURLToPath(new URL(`packages/${name}`, root));
  const { stdout } = await run('pnpm', ['pack', '--json', '--pack-destination', tarballs], { cwd });
  const { filename } = JSON.parse(stdout);
  const target = join(consumer, 'node_modules/@kimen', name);
  await mkdir(target, { recursive: true });
  await run('tar', ['-xf', resolve(tarballs, filename), '-C', target, '--strip-components=1']);
}

async function writeGuideFiles(consumer) {
  const source = await readFile(guide, 'utf8');
  for (const [file, language] of [
    ['view.js', 'js'],
    ['view.css', 'css'],
    ['build.mjs', 'js'],
    ['server.mjs', 'js'],
  ]) {
    const marker = `\n\`\`\`${language} title="${file}"\n`;
    const snippet = source.split(marker)[1]?.split('\n```')[0];
    assert.ok(snippet, `Missing executable ${file} in the consumer guide`);
    await writeFile(join(consumer, file), snippet);
  }
  await writeFile(
    join(consumer, 'package.json'),
    '{"name":"example-mcp-apps","private":true,"type":"module"}\n',
  );
}

/** Build the guide as an isolated app whose Kimen imports resolve only to tarball contents. */
export async function buildPackedConsumerExample(verify) {
  const temporary = await mkdtemp(join(tmpdir(), 'kimen-mcp-apps-consumer-'));
  try {
    const tarballs = join(temporary, 'tarballs');
    const consumer = join(temporary, 'consumer');
    await Promise.all([mkdir(tarballs), mkdir(consumer)]);
    await writeGuideFiles(consumer);

    for (const name of ['adapter-mcp-apps', 'catalog', 'elements', 'emitter', 'tokens']) {
      await unpackWorkspacePackage(name, tarballs, consumer);
    }
    // The frozen install already extracted Zod's registry tarball. Copy its
    // files into the consumer instead of asking npm to repack its own output.
    const zod = await realpath(join(packageRoot, 'node_modules/zod'));
    await cp(zod, join(consumer, 'node_modules/zod'), { recursive: true, dereference: true });
    // Only the build tool is supplied by the harness. The fixture bundles the
    // Kimen packages and zod from its own node_modules.
    const esbuild = dirname(createRequire(import.meta.url).resolve('esbuild/package.json'));
    await symlink(esbuild, join(consumer, 'node_modules/esbuild'), 'dir');

    await run(process.execPath, ['build.mjs'], { cwd: consumer });
    const { surface, offer, orderResult } = await import(
      pathToFileURL(join(consumer, 'server.mjs')).href
    );
    const spec = {
      version: 1,
      root: { component: 'example-status', id: 'status', props: { label: 'Ready' } },
    };
    assert.ok(
      surface.resource.text.includes('--ki-skeleton-bg:'),
      'Expected bundled waiting-state tokens',
    );
    assert.deepEqual(Object.keys(surface.catalog.components), ['example-status', 'ki-badge']);
    assert.ok(offer.ok);
    assert.deepEqual(orderResult(spec).structuredContent.kimenSurface.spec, spec);
    assert.throws(
      () => orderResult({ version: 1, root: { component: 'ki-button' } }),
      /unknown-component/u,
    );
    assert.throws(
      () =>
        orderResult({
          ...spec,
          root: {
            ...spec.root,
            props: { ...spec.root.props, destination: 'https://outside.example/order' },
          },
        }),
      /url-origin/u,
    );
    assert.equal(surface.toolMeta.ui.resourceUri, surface.resource.uri);
    return verify ? await verify({ consumer, tarballs }) : surface.resource.text;
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildPackedConsumerExample();
  console.log('Packed MCP Apps consumer guide: PASS');
}
