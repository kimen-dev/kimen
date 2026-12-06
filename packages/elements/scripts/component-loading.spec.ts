import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';

async function importGraph(entry: string) {
  const dist = new URL('../dist/components/', import.meta.url);
  const loaded = new Set<string>();
  const deferred = new Set<string>();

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
      ts.forEachChild(node, collect);
    }
    collect(source);
    await Promise.all(dependencies.map(visit));
  }

  await visit(new URL(entry, dist));
  return { loaded, deferred };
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

it.each(['ki-calendar.js', 'ki-date-picker.js', 'ki-form.js', 'ki-wizard.js'])(
  'defers subdivision validation from the static imports of %s',
  async (entry) => {
    const { loaded, deferred } = await importGraph(entry);
    for (const file of loaded) {
      const source = await readFile(new URL(`../dist/components/${file}`, import.meta.url), 'utf8');
      expect(source.includes('frgua'), file).toBe(false);
    }
    for (const suffix of ['', '-retry']) {
      const file = `ki-date-picker.subdivisions${suffix}.js`;
      expect(loaded.has(file)).toBe(false);
      expect(deferred.has(file)).toBe(true);
      const table = await importGraph(file);
      expect([...table.loaded]).toEqual([file]);
      const source = await readFile(new URL(`../dist/components/${file}`, import.meta.url), 'utf8');
      expect(source).toContain('frgua');
    }
  },
);
