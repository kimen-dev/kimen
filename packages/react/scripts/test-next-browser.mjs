import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { rm } from 'node:fs/promises';
import { clearTimeout, setTimeout } from 'node:timers';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const reporter = fileURLToPath(
  new URL('../../../scripts/lib/required-node-browser-tests.mjs', import.meta.url),
);
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' };
const run = (args, cwd, runEnv = env) =>
  execFileSync(process.execPath, args, { cwd, env: runEnv, stdio: 'inherit' });
const nodeTests = [
  '--unhandled-rejections=strict',
  '--test',
  '--test-reporter=spec',
  '--test-reporter-destination=stdout',
  `--test-reporter=${reporter}`,
  '--test-reporter-destination=stderr',
];

let fixture;
let server;
try {
  fixture = execFileSync(process.execPath, ['scripts/prepare-next-fixture.mjs'], {
    cwd: packageRoot,
    env,
    encoding: 'utf8',
  }).trim();

  const cli = 'node_modules/next/dist/bin/next';
  run([cli, 'build', '--webpack'], fixture);
  if (!process.argv.includes('--build-only')) {
    run(
      [...nodeTests, 'tests/next-in-process.test.mjs', 'tests/next-lowered-client.test.mjs'],
      packageRoot,
      { ...env, NODE_ENV: 'production', KIMEN_NEXT_FIXTURE: fixture },
    );
  }
  if (!process.argv.includes('--build-only') && !process.argv.includes('--in-process')) {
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
    run([...nodeTests, 'tests/next.browser.spec.mjs'], packageRoot, {
      ...env,
      KIMEN_NEXT_URL: url,
    });
  }
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  if (fixture) await rm(fixture, { recursive: true, force: true });
}
