import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { installLockedConsumer, readPackedManifest } from '../../release/consumer-install.mjs';

const run = promisify(execFile);
const root = new URL('../../../', import.meta.url);
const guide = new URL('site/docs/src/content/docs/guides/your-theme.mdx', root);

export function snippet(source, language, title) {
  const block = source.split(`\n\`\`\`${language} title="${title}"\n`)[1]?.split('\n```')[0];
  assert.ok(block, `Missing executable example ${title}`);
  return block;
}

export async function buildPackedThemeExample(
  t,
  { elements = false, manager = 'npm', beforeBuild = undefined } = {},
) {
  const temporary = await realpath(await mkdtemp(join(tmpdir(), 'kimen-packed-theme-')));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const cwd = join(temporary, 'app');
  await mkdir(cwd);
  const tarballs = new Map();
  const packages = elements ? ['tokens', 'elements'] : ['tokens'];
  const pack = async (name) => {
    const directory = fileURLToPath(new URL(`packages/${name}`, root));
    const { stdout } = await run(
      'npm',
      [
        'pack',
        directory,
        '--ignore-scripts',
        '--offline',
        '--json',
        '--pack-destination',
        temporary,
      ],
      { cwd, env: { ...process.env, npm_config_cache: join(temporary, 'npm') } },
    );
    const [{ filename }] = JSON.parse(stdout);
    return join(temporary, filename);
  };
  for (const name of packages) tarballs.set(`@kimen/${name}`, await pack(name));
  await installLockedConsumer({ root: cwd, tarballs, managers: [manager] });
  for (const [name, file] of tarballs) {
    const installed = await realpath(join(cwd, 'node_modules', name));
    if (manager === 'pnpm') {
      assert.ok(installed.startsWith(join(cwd, 'node_modules/.pnpm') + sep), installed);
    } else {
      assert.equal(installed, join(cwd, 'node_modules', name));
    }
    assert.deepEqual(
      await readFile(join(installed, 'package.json')),
      await readPackedManifest(file),
    );
  }

  const markdown = await readFile(guide, 'utf8');
  const configFile = 'kimen-theme.json';
  const configContent = snippet(markdown, 'json', configFile);
  const config = JSON.parse(configContent);
  const sources = new Set([
    ...config.sources,
    ...config.light,
    ...config.dark,
    ...Object.values(config.contrast).flat(),
    ...Object.values(config.reducedTransparency).flat(),
    ...Object.values(config.density).flat(),
  ]);
  await beforeBuild?.({ cwd, pack, markdown, config });
  await writeFile(join(cwd, configFile), JSON.stringify(config));
  for (const file of sources) await writeFile(join(cwd, file), snippet(markdown, 'json', file));

  const cli = (...args) => run(join(cwd, 'node_modules/.bin/kimen-tokens'), args, { cwd });
  const commands = snippet(markdown, 'sh', 'Build and check')
    .split('\n')
    .map((line) => {
      const [manager, exec, bin, ...args] = line.trim().split(/\s+/u);
      assert.deepEqual([manager, exec, bin], ['pnpm', 'exec', 'kimen-tokens']);
      return args;
    });
  assert.deepEqual(
    commands.map(([command]) => command),
    ['build-theme', 'check-theme'],
  );
  for (const args of commands) await cli(...args);
  const css = await readFile(join(cwd, config.output.css), 'utf8');
  const compiled = JSON.parse(await readFile(join(cwd, config.output.compiled), 'utf8'));
  return { cwd, cli, css, compiled, markdown };
}
