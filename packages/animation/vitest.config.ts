import { join } from 'node:path';

import { defineConfig } from 'vitest/config';

const root = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
export default defineConfig({
  ...(root ? { cacheDir: join(root, 'vite/animation-node') } : {}),
  test: { include: ['tests/**/*.spec.ts'] },
});
