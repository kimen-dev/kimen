import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, expect, it } from 'vitest';

import { publishDeclarations } from './published-declarations.mjs';

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

function packageWith(files) {
  const root = mkdtempSync(join(tmpdir(), 'kimen-native-declarations-'));
  roots.push(root);
  for (const [path, source] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), source);
  }
  return root;
}

const manifest = {
  exports: { './ki-alert': { types: './dist/types/ki-alert.d.ts', import: './dist/ki-alert.js' } },
};

it('keeps the declarations an export reaches and removes the internal ones', async () => {
  const root = packageWith({
    'dist/ki-alert.js': 'export {};\n',
    'dist/types/ki-alert.d.ts': "export type { KiAlertProps } from './props.js';\n",
    'dist/types/props.d.ts': 'export interface KiAlertProps {}\n',
    'dist/types/internal/layout.d.ts': 'export {};\n',
  });
  await publishDeclarations(root, manifest);
  expect(existsSync(join(root, 'dist/types/ki-alert.d.ts'))).toBe(true);
  expect(existsSync(join(root, 'dist/types/props.d.ts'))).toBe(true);
  expect(existsSync(join(root, 'dist/types/internal/layout.d.ts'))).toBe(false);
});

it('removes the build alias of the default glyphs from a published declaration', async () => {
  const root = packageWith({
    'dist/ki-alert.js': 'export {};\n',
    'dist/types/ki-alert.d.ts':
      "import '#kimen-glyph/circle-check';\nimport '#kimen-glyph/x';\nimport type { ReactElement } from 'react';\n",
  });
  await publishDeclarations(root, manifest);
  expect(readFileSync(join(root, 'dist/types/ki-alert.d.ts'), 'utf8')).toBe(
    "import type { ReactElement } from 'react';\n",
  );
});

it('keeps the bundles this repository tests, which the package leaves out', async () => {
  const root = packageWith({
    'dist/ki-alert.js': 'export {};\n',
    'dist/shared/icon-registry.js': 'export {};\n',
    'dist/types/ki-alert.d.ts': 'export {};\n',
  });
  await publishDeclarations(root, manifest);
  expect(existsSync(join(root, 'dist/shared/icon-registry.js'))).toBe(true);
});
