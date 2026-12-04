import { execFile } from 'node:child_process';
import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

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
    if (hydrate) {
      // The scratch-only server renderer stays outside the consumer package's dist.
      const config = join(elements, 'stencil.config.ts');
      const source = await readFile(config, 'utf8');
      const anchor = '  outputTargets: [\n';
      const [before, after, ...remaining] = source.split(anchor);
      if (after === undefined || remaining.length > 0) {
        throw new Error('Expected exactly one Elements outputTargets declaration');
      }
      await writeFile(
        config,
        `${before}${anchor}    { type: 'dist-hydrate-script', dir: 'hydrate-measurement', minify: true, generatePackageJson: false },\n${after}`,
      );
    }
    const tokens = join(root, 'packages/tokens');
    const { scripts } = JSON.parse(await readFile(join(elements, 'package.json'), 'utf8'));
    const env = {
      ...process.env,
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
      await exec('/bin/sh', ['-c', scripts.build], {
        cwd: elements,
        env,
        maxBuffer: 8 * 1024 * 1024,
      });
    } catch (error) {
      throw new Error(
        `Scratch release build failed (hydrate=${hydrate})\n${error.stdout}\n${error.stderr}`,
        { cause: error },
      );
    }
    return elements;
  }

  return {
    sourceCommit,
    clientOnly: await build('client', false),
    hydrateReady: await build('server', true),
  };
}
