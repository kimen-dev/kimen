// The agent plugin starts kimen-mcp with npx, and maintainers open their agents
// in this checkout. Two repository settings can stop that launch here and
// nowhere else: npm counting packages/mcp-server as already installed, and the
// release-age window refusing a version published minutes ago. The test runs
// the plugin's own command at the root against a local registry.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const readRepositoryJson = async (path) =>
  JSON.parse(await readFile(join(repositoryRoot, path), 'utf8'));

/** Packs a stand-in for the published server that only prints its version. */
async function packStandIn(directory, { name, version }, env) {
  await mkdir(directory);
  const manifest = { name, version, bin: { 'kimen-mcp': 'kimen-mcp.mjs' } };
  await writeFile(join(directory, 'package.json'), JSON.stringify(manifest));
  await writeFile(
    join(directory, 'kimen-mcp.mjs'),
    `#!/usr/bin/env node\nconsole.log('kimen-mcp ${version} from the registry');\n`,
  );
  const { stdout } = await run('npm', ['pack', '--offline', '--ignore-scripts', '--json'], {
    cwd: directory,
    env,
  });
  const [{ filename, integrity }] = JSON.parse(stdout);
  return { manifest, integrity, tarball: await readFile(join(directory, filename)) };
}

/** Serves one package whose only version was published at this moment. */
async function serveJustPublished({ manifest, integrity, tarball }) {
  const { name, version } = manifest;
  const publishedAt = new Date().toISOString();
  const server = createServer((request, response) => {
    const path = decodeURIComponent(request.url);
    const origin = `http://${request.headers.host}`;
    if (path === `/${name}`) {
      response.setHeader('content-type', 'application/json');
      response.end(
        JSON.stringify({
          name,
          'dist-tags': { latest: version },
          time: { created: publishedAt, modified: publishedAt, [version]: publishedAt },
          versions: {
            [version]: { ...manifest, dist: { integrity, tarball: `${origin}/package.tgz` } },
          },
        }),
      );
    } else if (path === '/package.tgz') {
      response.end(tarball);
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

test('the agent plugin starts a just-published kimen-mcp inside this repository', async (t) => {
  const { command, args } = (await readRepositoryJson('plugins/kimen/mcp_config.json')).mcpServers
    .kimen;
  const { name, version } = await readRepositoryJson('packages/mcp-server/package.json');
  assert.ok(args.includes(`${name}@${version}`), 'the plugin pins the version of the workspace');

  const root = await mkdtemp(join(tmpdir(), 'kimen-plugin-launch-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const env = {
    HOME: root,
    PATH: process.env.PATH,
    npm_config_audit: 'false',
    npm_config_cache: join(root, 'cache'),
    npm_config_update_notifier: 'false',
  };
  const registry = await serveJustPublished(
    await packStandIn(join(root, 'package'), { name, version }, env),
  );
  t.after(() => registry.close());

  const { stdout } = await run(command, args, {
    cwd: repositoryRoot,
    env: { ...env, npm_config_registry: `http://127.0.0.1:${registry.address().port}/` },
    timeout: 60_000,
  });
  assert.equal(stdout, `kimen-mcp ${version} from the registry\n`);
});
