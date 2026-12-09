import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { describe, expect, it, onTestFinished } from 'vitest';

import { removeSourceMaps, withoutSourceMapLink } from '../lib/unpublished-source-maps.mjs';

// @spec:151-release-automation#S13

const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );

async function aDirectory(files) {
  const root = await mkdtemp(join(tmpdir(), 'kimen-unmap-'));
  onTestFinished(() => rm(root, { force: true, recursive: true }));
  for (const [path, contents] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), contents);
  }
  return root;
}

describe('published output without source maps', () => {
  it('S13 removes every map under the directory and the link of the module it is named after', async () => {
    const root = await aDirectory({
      'dist/fesm2022/kimen-angular.mjs':
        'export class A {}\n\n//# sourceMappingURL=kimen-angular.mjs.map\n',
      'dist/fesm2022/kimen-angular.mjs.map': '{}',
      'dist/index.js':
        'export {};\n//# sourceMappingURL=index.js.map\n\n  //# sourceMappingURL=index.js.map',
      'dist/index.js.map': '{}',
      'dist/orphan.js.map': '{}',
      'dist/plain.js': 'export const plain = 1;\n',
      'dist/types/index.d.ts': 'export {};\n',
    });

    await expect(removeSourceMaps(join(root, 'dist'))).resolves.toEqual([
      'fesm2022/kimen-angular.mjs.map',
      'index.js.map',
      'orphan.js.map',
    ]);

    expect(await readFile(join(root, 'dist/fesm2022/kimen-angular.mjs'), 'utf8')).toBe(
      'export class A {}\n',
    );
    expect(await readFile(join(root, 'dist/index.js'), 'utf8')).toBe('export {};\n');
    expect(await readFile(join(root, 'dist/plain.js'), 'utf8')).toBe('export const plain = 1;\n');
    expect(await readFile(join(root, 'dist/types/index.d.ts'), 'utf8')).toBe('export {};\n');
    for (const map of ['fesm2022/kimen-angular.mjs.map', 'index.js.map', 'orphan.js.map']) {
      expect(await exists(join(root, 'dist', map))).toBe(false);
    }
  });

  it('S13 a second pass changes nothing, and a link to another map stays', async () => {
    const root = await aDirectory({
      'dist/a.js': 'export const a = 1;\n//# sourceMappingURL=other.js.map\n',
      'dist/a.js.map': '{}',
    });

    await expect(removeSourceMaps(join(root, 'dist'))).resolves.toEqual(['a.js.map']);
    await expect(removeSourceMaps(join(root, 'dist'))).resolves.toEqual([]);

    expect(await readFile(join(root, 'dist/a.js'), 'utf8')).toBe(
      'export const a = 1;\n//# sourceMappingURL=other.js.map\n',
    );
  });

  it('S13 fails when the directory was never built', async () => {
    const root = await aDirectory({});

    await expect(removeSourceMaps(join(root, 'dist'))).rejects.toThrow(/ENOENT/u);
  });

  it('S13 drops only the lines that link the named map', () => {
    expect(withoutSourceMapLink('a;\n//# sourceMappingURL=x.js.map\nb;\n', 'x.js.map')).toBe(
      'a;\nb;\n',
    );
    expect(withoutSourceMapLink('a;\n//# sourceMappingURL=y.js.map\n', 'x.js.map')).toBeNull();
    expect(withoutSourceMapLink('// see //# sourceMappingURL=x.js.map\n', 'x.js.map')).toBeNull();
    expect(withoutSourceMapLink('//# sourceMappingURL=x.js.map', 'x.js.map')).toBe('\n');
  });
});
