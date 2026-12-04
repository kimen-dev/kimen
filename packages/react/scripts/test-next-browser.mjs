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

let fixture;
let server;
try {
  let nextPackage = process.env.KIMEN_NEXT_PACKAGE;
  if (!nextPackage && process.env.CI === 'true') {
    const installDir = join(scratch, 'dependencies');
    await mkdir(installDir);
    await writeFile(join(installDir, 'package.json'), '{"private":true}\n');
    execFileSync(
      'npm',
      [
        'install',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--save-exact',
        'next@16.4.6',
        'react@19.3.1',
        'react-dom@19.3.1',
      ],
      { cwd: installDir, env, stdio: 'inherit' },
    );
    nextPackage = join(installDir, 'node_modules/next');
  }
  if (!nextPackage)
    throw new Error('Set KIMEN_NEXT_PACKAGE to the installed Next package directory');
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
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  if (fixture) await rm(fixture, { recursive: true, force: true });
  await rm(scratch, { recursive: true, force: true });
}
