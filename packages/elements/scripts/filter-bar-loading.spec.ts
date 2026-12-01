import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';

it('keeps configurably loaded controls out of the filter bar static import graph', async () => {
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

  await visit(new URL('ki-filter-bar.js', dist));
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
