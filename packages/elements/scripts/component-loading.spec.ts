import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import ts from 'typescript';
import { expect, it } from 'vitest';

async function importGraph(entry: string) {
  const dist = new URL('../dist/components/', import.meta.url);
  const loaded = new Set<string>();
  const deferred = new Set<string>();
  const assets = new Set<string>();

  async function visit(url: URL): Promise<void> {
    const file = basename(url.pathname);
    if (loaded.has(file)) return;
    loaded.add(file);
    const source = ts.createSourceFile(file, await readFile(url, 'utf8'), ts.ScriptTarget.Latest);
    const dependencies: URL[] = [];
    function collect(node: ts.Node): void {
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        dependencies.push(new URL(node.moduleSpecifier.text, url));
      }
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const [target] = node.arguments;
        if (target && ts.isStringLiteral(target)) deferred.add(basename(target.text));
      }
      if (ts.isNewExpression(node) && node.expression.getText(source) === 'URL') {
        const [target] = node.arguments ?? [];
        if (target && ts.isStringLiteral(target)) assets.add(new URL(target.text, url).href);
      }
      ts.forEachChild(node, collect);
    }
    collect(source);
    await Promise.all(dependencies.map(visit));
  }

  await visit(new URL(entry, dist));
  return { loaded, deferred, assets };
}

it('keeps configurably loaded controls out of the filter bar static import graph', async () => {
  const { loaded, deferred } = await importGraph('ki-filter-bar.js');
  for (const tag of [
    'ki-menu',
    'ki-menu-item',
    'ki-segmented-control',
    'ki-segment',
    'ki-select',
  ]) {
    const chunk = new RegExp(`^${tag}\\d*\\.js$`, 'u');
    expect([...loaded].filter((file) => chunk.test(file))).toEqual([]);
    expect([...deferred].some((file) => chunk.test(file))).toBe(true);
  }
});

it.each(['ki-calendar.js', 'ki-date-picker.js'])(
  'loads exact subdivisions as a separate JSON asset from %s',
  async (entry) => {
    const { loaded, deferred, assets } = await importGraph(entry);
    const subdivisions = /^ki-date-picker\.subdivisions\d*\.js$/u;
    expect([...loaded].some((file) => subdivisions.test(file))).toBe(false);
    const asset = [...assets].find((url) => url.endsWith('/ki-date-picker.subdivisions.json'));
    expect(asset).toBeDefined();
    expect([...deferred].some((file) => subdivisions.test(file))).toBe(false);
    if (!asset) throw new Error('Missing subdivision asset');
    const source = await readFile(new URL(asset));
    // The deferred download measured 4,219 B with bundled zlib.
    expect(brotliCompressSync(source).length).toBeLessThanOrEqual(4_283);
    const data: unknown = JSON.parse(source.toString('utf8'));
    expect(data).toMatchObject({
      subdivisionCodes: { us: { aa: expect.any(String) } },
      subdivisionRegions: { cn71: 'twzzzz' },
    });
    for (const file of loaded) {
      const module = await readFile(new URL(`../dist/components/${file}`, import.meta.url), 'utf8');
      expect(module.includes('frgua'), file).toBe(false);
    }
  },
);
