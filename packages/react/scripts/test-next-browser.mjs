import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clearTimeout, setTimeout } from 'node:timers';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), 'kimen-next-test-'));
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' };
const run = (args, cwd, runEnv = env) =>
  execFileSync(process.execPath, args, { cwd, env: runEnv, stdio: 'inherit' });

const pins = ['next@16.4.6', 'react@19.3.1', 'react-dom@19.3.1'];
const prepareDependencies = process.argv.includes('--prepare-dependencies');

function installFixtureDependencies(installDir) {
  const local = process.env.CI !== 'true' && !prepareDependencies;
  try {
    execFileSync(
      'npm',
      [
        'install',
        ...(local ? ['--offline'] : ['--prefer-offline']),
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--save-exact',
        ...pins,
      ],
      { cwd: installDir, env, stdio: 'inherit' },
    );
  } catch (error) {
    throw new Error(
      `Pinned Next browser dependencies are unavailable (${pins.join(', ')}). Populate the cache from a connected shell:\n` +
        '  bash scripts/gates/cache-env.sh -- node packages/react/scripts/test-next-browser.mjs --prepare-dependencies',
      { cause: error },
    );
  }
}

async function provisionNext() {
  const installDir = join(scratch, 'dependencies');
  await mkdir(installDir);
  await writeFile(join(installDir, 'package.json'), '{"private":true}\n');
  installFixtureDependencies(installDir);
  return join(installDir, 'node_modules/next');
}

let fixture;
let server;
try {
  const nextPackage = prepareDependencies
    ? await provisionNext()
    : process.env.KIMEN_NEXT_PACKAGE || (await provisionNext());
  if (!prepareDependencies) {
    fixture = execFileSync(process.execPath, ['scripts/prepare-next-fixture.mjs', nextPackage], {
      cwd: packageRoot,
      env,
      encoding: 'utf8',
    }).trim();

    const cli = 'node_modules/next/dist/bin/next';
    run([cli, 'build', '--webpack'], fixture);
    if (!process.argv.includes('--build-only')) {
      server = spawn(process.execPath, [cli, 'start', '--hostname', '127.0.0.1', '--port', '0'], {
        cwd: fixture,
        env,
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      let output = '';
      const url = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Next fixture did not start')), 30_000);
        timeout.unref();
        server.once('error', reject);
        server.once('exit', (code) => reject(new Error(`Next fixture exited with ${code}`)));
        server.stdout.on('data', (chunk) => {
          process.stdout.write(chunk);
          output += chunk;
          const local = /http:\/\/127\.0\.0\.1:\d+/u.exec(output)?.[0];
          if (local && output.includes('Ready')) {
            clearTimeout(timeout);
            resolve(local);
          }
        });
      });
      // The smoke test uses the same prepared Playwright engine as the workspace gate.
      run(['--test', 'tests/next.browser.spec.mjs'], packageRoot, { ...env, KIMEN_NEXT_URL: url });
    }
  }
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  if (fixture) await rm(fixture, { recursive: true, force: true });
  await rm(scratch, { recursive: true, force: true });
}
