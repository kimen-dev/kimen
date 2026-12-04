import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
});

it.each(['18', '19'])('keeps React %s and a fresh guide optimizer cache', async (major) => {
  const cacheRoot = join(process.cwd(), 'reports', 'config-test-cache');
  const modules = major === '18' ? join(cacheRoot, 'react18', 'node_modules') : undefined;
  vi.stubEnv('KIMEN_WORKTREE_CACHE_ROOT', cacheRoot);
  vi.stubEnv('KIMEN_REACT_TEST_MAJOR', major);
  vi.stubEnv('KIMEN_REACT_TEST_NODE_MODULES', modules);

  vi.resetModules();
  const { default: config } = await import('../vitest.config');
  expect(config.cacheDir).toBe(join(cacheRoot, 'vite', `react-wrapper-${major}`));
  expect(config.define?.['__KIMEN_EXPECTED_REACT_MAJOR__']).toBe(JSON.stringify(major));
  expect(config.resolve?.alias).toEqual(
    modules
      ? { react: join(modules, 'react'), 'react-dom': join(modules, 'react-dom') }
      : undefined,
  );
  expect(config.test?.projects?.[1]).toMatchObject({
    extends: './tests/examples/vitest-browser.config.ts',
    test: { name: 'react-guide-cold-cache-browser' },
  });
  const guide = config.test?.projects?.[1];
  if (!guide || typeof guide === 'string') throw new Error('missing React guide browser project');
  const guideCache = 'cacheDir' in guide ? guide.cacheDir : undefined;
  expect(guideCache).toContain(join(cacheRoot, 'vite', 'react-guide'));

  vi.resetModules();
  const { default: next } = await import('../vitest.config');
  expect(next.test?.projects?.[1]).not.toMatchObject({ cacheDir: guideCache });
});
