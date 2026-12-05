import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';

let fixture: string | undefined;

afterEach(() => {
  vi.unstubAllEnvs();
  if (fixture) rmSync(fixture, { recursive: true, force: true });
  fixture = undefined;
});

it.each(['18', '19'])('keeps React %s and a fresh guide optimizer cache', async (major) => {
  const cacheRoot = join(process.cwd(), 'reports', 'config-test-cache');
  let peerRoot: string | undefined;
  if (major === '18') {
    fixture = mkdtempSync(join(tmpdir(), 'kimen-react-config-'));
    peerRoot = realpathSync(fixture);
    for (const [name, entries] of [
      ['react', ['index', 'jsx-runtime', 'jsx-dev-runtime']],
      ['react-dom', ['index', 'client', 'server', 'server.browser']],
    ] as const) {
      const directory = join(peerRoot, 'node_modules', name);
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, 'package.json'), JSON.stringify({ version: '18.3.1' }));
      for (const entry of entries) writeFileSync(join(directory, `${entry}.js`), '');
    }
  }
  vi.stubEnv('KIMEN_WORKTREE_CACHE_ROOT', cacheRoot);
  vi.stubEnv('KIMEN_REACT_TEST_PEER_ROOT', peerRoot);

  vi.resetModules();
  const { default: config } = await import('../vitest.config');
  expect(config.cacheDir).toBe(join(cacheRoot, 'vite', `react-wrapper-${major}`));
  const expectedMajor = JSON.stringify(major);
  expect(config.define?.['__KIMEN_EXPECTED_REACT_MAJOR__']).toBe(expectedMajor);
  const [wrapper, guide] = config.test?.projects ?? [];
  const alias = peerRoot
    ? [
        { find: /^react$/u, replacement: join(peerRoot, 'node_modules/react/index.js') },
        {
          find: /^react\/jsx-runtime$/u,
          replacement: join(peerRoot, 'node_modules/react/jsx-runtime.js'),
        },
        {
          find: /^react\/jsx-dev-runtime$/u,
          replacement: join(peerRoot, 'node_modules/react/jsx-dev-runtime.js'),
        },
        { find: /^react-dom$/u, replacement: join(peerRoot, 'node_modules/react-dom/index.js') },
        {
          find: /^react-dom\/client$/u,
          replacement: join(peerRoot, 'node_modules/react-dom/client.js'),
        },
        {
          find: /^react-dom\/server$/u,
          replacement: join(peerRoot, 'node_modules/react-dom/server.browser.js'),
        },
      ]
    : undefined;
  expect(config.resolve?.alias).toEqual(alias);
  expect(wrapper).toMatchObject({
    cacheDir: config.cacheDir,
    test: { name: 'react-wrapper-browser' },
  });
  expect(guide).toMatchObject({
    extends: './tests/examples/vitest-browser.config.ts',
    test: { name: 'react-guide-cold-cache-browser' },
  });
  for (const project of [wrapper, guide]) {
    if (!project || typeof project !== 'object') throw new Error('missing React browser project');
    expect('define' in project && project.define).toMatchObject({
      __KIMEN_EXPECTED_REACT_MAJOR__: expectedMajor,
    });
    const resolve = 'resolve' in project ? project.resolve : undefined;
    expect(resolve?.alias).toEqual(alias);
  }
  const guideCache =
    guide && typeof guide === 'object' && 'cacheDir' in guide ? guide.cacheDir : undefined;
  expect(guideCache).toContain(join(cacheRoot, 'vite', 'react-guide', major));

  vi.resetModules();
  const { default: next } = await import('../vitest.config');
  expect(next.test?.projects?.[1]).not.toMatchObject({ cacheDir: guideCache });
});
