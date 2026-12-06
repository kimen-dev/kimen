import { join } from 'node:path';

import { defineConfig } from 'vitest/config';

const cacheRoot = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const cacheDir = cacheRoot ? join(cacheRoot, 'vite/mcp-server-browser') : undefined;

export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  test: {
    name: 'mcp-server-browser',
    // The test drives Chromium via Playwright Core and the packaged server over stdio.
    environment: 'node',
    include: ['tests/animation-browser.spec.ts', 'tests/consumer-view.browser.spec.ts'],
    testTimeout: 30_000,
  },
});
