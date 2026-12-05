import { execFile } from 'node:child_process';
import { mkdir, readFile, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { performance } from 'node:perf_hooks';

const exec = promisify(execFile);

// The release gate runs the package build through Nx. Execute that same build
// script and post-processing on a source snapshot using the installed tooling.
export async function buildReleaseVariants(workspaceRoot, scratch) {
  const { stdout } = await exec('git', ['rev-parse', 'HEAD'], { cwd: workspaceRoot });
  const sourceCommit = stdout.trim();
  const archive = join(scratch, 'source.tar');
  await exec('git', ['archive', '--output', archive, sourceCommit], { cwd: workspaceRoot });

  async function build(name, hydrate) {
    const root = join(scratch, name);
    await mkdir(root);
    await exec('tar', ['-xf', archive, '-C', root]);
    await Promise.all(
      ['node_modules', 'packages/elements/node_modules', 'packages/tokens/node_modules'].map(
        (path) => symlink(join(workspaceRoot, path), join(root, path), 'dir'),
      ),
    );
    const elements = join(root, 'packages/elements');
    const tokens = join(root, 'packages/tokens');
    const { scripts } = JSON.parse(await readFile(join(elements, 'package.json'), 'utf8'));
    const env = {
      ...process.env,
      KIMEN_SSR_CLIENT_ONLY: hydrate ? '0' : '1',
      PATH: [
        join(elements, 'node_modules/.bin'),
        join(root, 'node_modules/.bin'),
        process.env.PATH,
      ].join(':'),
    };
    try {
      // Supply the token CSS consumed by the Elements post-build surface generator.
      await exec('node', ['build.mjs'], { cwd: tokens, env });
      // Run the exact release lifecycle without invoking pnpm on linked dependencies.
      const start = performance.now();
      const command = hydrate ? scripts.build : 'node scripts/generate-icons.mjs && stencil build';
      const { stdout } = await exec('/bin/sh', ['-c', command], {
        cwd: elements,
        env,
        maxBuffer: 8 * 1024 * 1024,
      });
      const seconds = /build finished.*?in ([0-9.]+) s/u.exec(stdout)?.[1];
      if (!seconds) throw new Error('Stencil did not report its build time');
      return {
        elements,
        milliseconds: Number(seconds) * 1000,
        lifecycleMs: Math.round(performance.now() - start),
      };
    } catch (error) {
      throw new Error(
        `Scratch release build failed (hydrate=${hydrate})\n${error.stdout}\n${error.stderr}`,
        { cause: error },
      );
    }
  }

  const client = await build('client', false);
  const server = await build('server', true);
  return {
    sourceCommit,
    clientOnly: client.elements,
    hydrateReady: server.elements,
    buildMilliseconds: {
      clientOnly: client.milliseconds,
      hydrateReady: server.milliseconds,
      releaseLifecycle: server.lifecycleMs,
    },
  };
}
